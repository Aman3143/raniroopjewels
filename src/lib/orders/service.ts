import crypto from "crypto";
import {
  InventoryChangeReason,
  OrderStatus,
  OutboxEventType,
  PaymentStatus,
  Prisma,
  ProductStatus,
  RefundStatus,
} from "@prisma/client";
import { prisma } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { formatPaiseToINR, serializePaise } from "@/lib/money";
import { getCartSummary, type CartIdentity } from "@/lib/cart/service";
import { reserveInventoryTx } from "@/lib/inventory/service";
import { enqueueOutboxEventTx } from "@/lib/outbox/service";
import {
  createRazorpayOrder,
  createRazorpayRefund,
  getRazorpayConfig,
  verifyRazorpayCheckoutSignature,
} from "@/lib/payments/razorpay";
import {
  adminRefundSchema,
  adminUpdateOrderSchema,
  cancelOrderSchema,
  createCheckoutOrderSchema,
  verifyRazorpayPaymentSchema,
} from "@/lib/validation/checkout";

function generateOrderNumber(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `RRJ-${year}-${suffix}`;
}

const orderDetailInclude = {
  items: { orderBy: { createdAt: "asc" as const } },
  payments: { orderBy: { createdAt: "desc" as const } },
  refunds: { orderBy: { createdAt: "desc" as const } },
  shipment: true,
  user: { select: { id: true, name: true, email: true, phone: true } },
} satisfies Prisma.OrderInclude;

type OrderWithDetails = Prisma.OrderGetPayload<{
  include: typeof orderDetailInclude;
}>;

export function serializeOrder(o: OrderWithDetails) {
  return {
    id: o.id,
    orderNumber: o.orderNumber,
    status: o.status,
    paymentStatus: o.paymentStatus,
    customerEmail: o.customerEmail,
    customerPhone: o.customerPhone,
    customer: o.user,
    shippingAddressSnapshot: o.shippingAddressSnapshot,
    subtotalInPaise: serializePaise(o.subtotalInPaise),
    shippingInPaise: serializePaise(o.shippingInPaise),
    taxInPaise: serializePaise(o.taxInPaise),
    discountInPaise: serializePaise(o.discountInPaise),
    totalInPaise: serializePaise(o.totalInPaise),
    totalINR: Number(o.totalInPaise / 100n),
    totalFormatted: formatPaiseToINR(o.totalInPaise),
    giftNote: o.giftNote,
    adminNotes: o.adminNotes,
    items: o.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      variantId: item.variantId,
      titleSnapshot: item.titleSnapshot,
      variantSnapshot: item.variantSnapshot,
      skuSnapshot: item.skuSnapshot,
      unitPriceInPaise: serializePaise(item.unitPriceInPaise),
      unitPriceINR: Number(item.unitPriceInPaise / 100n),
      quantity: item.quantity,
      lineTotalInPaise: serializePaise(item.lineTotalInPaise),
      lineTotalINR: Number(item.lineTotalInPaise / 100n),
    })),
    payments: o.payments.map((p) => ({
      id: p.id,
      provider: p.provider,
      providerOrderId: p.providerOrderId,
      providerPaymentId: p.providerPaymentId,
      amountInPaise: serializePaise(p.amountInPaise),
      currency: p.currency,
      method: p.method,
      status: p.status,
      createdAt: p.createdAt.toISOString(),
    })),
    refunds: o.refunds.map((r) => ({
      id: r.id,
      provider: r.provider,
      providerRefundId: r.providerRefundId,
      amountInPaise: serializePaise(r.amountInPaise),
      amountINR: Number(r.amountInPaise / 100n),
      reason: r.reason,
      status: r.status,
      createdAt: r.createdAt.toISOString(),
    })),
    shipment: o.shipment
      ? {
          courierName: o.shipment.courierName,
          trackingNumber: o.shipment.trackingNumber,
          trackingUrl: o.shipment.trackingUrl,
          shippedAt: o.shipment.shippedAt?.toISOString() ?? null,
          deliveredAt: o.shipment.deliveredAt?.toISOString() ?? null,
          statusNotes: o.shipment.statusNotes,
        }
      : null,
    createdAt: o.createdAt.toISOString(),
    updatedAt: o.updatedAt.toISOString(),
  };
}

/**
 * Creates a server-verified checkout order from the live PostgreSQL cart.
 * - Never trusts client-submitted prices or totals.
 * - Prevents duplicate orders via `Order.idempotencyKey`.
 * - Initializes Razorpay TEST MODE order when Razorpay test credentials are configured.
 */
export async function createCheckoutOrder(params: {
  identity: CartIdentity;
  userEmail?: string | null;
  input: unknown;
}) {
  const data = createCheckoutOrderSchema.parse(params.input);

  // 1. Idempotency check: prevent duplicate order creation on double-click/retries
  const existingOrder = await prisma.order.findUnique({
    where: { idempotencyKey: data.idempotencyKey },
    include: orderDetailInclude,
  });
  if (existingOrder) {
    if (
      params.identity.userId &&
      existingOrder.userId &&
      existingOrder.userId !== params.identity.userId
    ) {
      throw new AppError("Idempotency key conflict.", 409, "IDEMPOTENCY_CONFLICT");
    }
    const rzpCfg = getRazorpayConfig();
    return {
      order: serializeOrder(existingOrder),
      razorpay: existingOrder.payments[0]?.providerOrderId
        ? {
            orderId: existingOrder.payments[0].providerOrderId,
            keyId: rzpCfg?.keyId ?? null,
            amountInPaise: serializePaise(existingOrder.totalInPaise),
            currency: "INR",
            mode: rzpCfg?.mode ?? "TEST",
          }
        : null,
      idempotentReplay: true,
    };
  }

  // 2. Resolve and verify shipping address
  let shippingSnapshot: Record<string, unknown>;
  let customerPhone: string;
  if (data.addressId) {
    if (!params.identity.userId) {
      throw new AppError(
        "Sign in to use a saved shipping address.",
        401,
        "UNAUTHORIZED"
      );
    }
    const addr = await prisma.address.findFirst({
      where: { id: data.addressId, userId: params.identity.userId },
    });
    if (!addr) {
      throw new AppError("Saved address not found.", 404, "ADDRESS_NOT_FOUND");
    }
    customerPhone = addr.phone;
    shippingSnapshot = {
      fullName: addr.fullName,
      phone: addr.phone,
      line1: addr.line1,
      line2: addr.line2,
      landmark: addr.landmark,
      city: addr.city,
      state: addr.state,
      pincode: addr.pincode,
    };
  } else {
    const addr = data.shippingAddress!;
    customerPhone = addr.phone;
    shippingSnapshot = { ...addr };
  }

  const customerEmail = params.userEmail ?? data.customerEmail;
  if (!customerEmail) {
    throw new AppError(
      "A valid email address is required for order confirmation.",
      400,
      "EMAIL_REQUIRED"
    );
  }

  // 3. Recompute cart strictly server-side from live PostgreSQL prices & stock
  const cartSummary = await getCartSummary(params.identity, {
    coupon: data.couponCode,
    giftWrap: data.giftWrap,
  });

  if (cartSummary.items.length === 0) {
    throw new AppError("Your shopping bag is empty.", 400, "EMPTY_CART");
  }

  if (cartSummary.stockIssues.length > 0) {
    throw new AppError(
      "One or more items in your bag are out of stock or exceed available inventory.",
      409,
      "INSUFFICIENT_STOCK",
      { stockIssues: cartSummary.stockIssues }
    );
  }

  // Re-verify active products/variants in DB right before creating order
  const variantIds = cartSummary.items.map((i) => i.variantId);
  const liveVariants = await prisma.productVariant.findMany({
    where: {
      id: { in: variantIds },
      isActive: true,
      product: { status: ProductStatus.ACTIVE },
    },
    include: { product: { select: { id: true, title: true } } },
  });
  const variantMap = new Map(liveVariants.map((v) => [v.id, v]));

  for (const item of cartSummary.items) {
    const lv = variantMap.get(item.variantId);
    if (!lv || lv.stockQty < item.quantity) {
      throw new AppError(
        `Insufficient stock for ${item.name} (${item.finish}).`,
        409,
        "INSUFFICIENT_STOCK"
      );
    }
  }

  const subtotalInPaise = BigInt(cartSummary.totals.subtotalInPaise);
  const giftWrapInPaise = BigInt(cartSummary.totals.giftWrapInPaise);
  const discountInPaise = BigInt(cartSummary.totals.discountInPaise);
  const shippingInPaise = BigInt(cartSummary.totals.shippingInPaise);
  const totalInPaise = BigInt(cartSummary.totals.totalInPaise);

  const orderNumber = generateOrderNumber();

  // 4. Create Razorpay TEST MODE order if configured (never live unless unlocked)
  const rzpCfg = getRazorpayConfig();
  let providerOrderId: string | null = null;
  if (rzpCfg) {
    const rzpOrder = await createRazorpayOrder({
      amountInPaise: totalInPaise,
      receipt: orderNumber,
      notes: { orderNumber, customerEmail },
    });
    providerOrderId = rzpOrder.id;
  } else {
    // Deterministic test placeholder order id when Razorpay test env keys are not yet loaded
    providerOrderId = `order_test_${crypto.randomBytes(8).toString("hex")}`;
  }

  // 5. Persist Order + Immutable OrderItem snapshots + Payment(PENDING)
  const created = await prisma.$transaction(async (tx) => {
    const order = await tx.order.create({
      data: {
        orderNumber,
        idempotencyKey: data.idempotencyKey,
        userId: params.identity.userId ?? null,
        customerEmail,
        customerPhone,
        shippingAddressSnapshot: shippingSnapshot as Prisma.InputJsonValue,
        subtotalInPaise: subtotalInPaise + giftWrapInPaise,
        shippingInPaise,
        taxInPaise: 0n,
        discountInPaise,
        totalInPaise,
        giftNote: data.giftNote ?? cartSummary.giftNote ?? null,
        status: OrderStatus.PENDING_PAYMENT,
        paymentStatus: PaymentStatus.PENDING,
        items: {
          create: cartSummary.items.map((item) => {
            const lv = variantMap.get(item.variantId)!;
            const lineTotal = lv.priceInPaise * BigInt(item.quantity);
            return {
              productId: lv.product.id,
              variantId: lv.id,
              titleSnapshot: lv.product.title,
              variantSnapshot: lv.name,
              skuSnapshot: lv.sku,
              unitPriceInPaise: lv.priceInPaise,
              quantity: item.quantity,
              lineTotalInPaise: lineTotal,
            };
          }),
        },
        payments: {
          create: {
            provider: "RAZORPAY",
            providerOrderId,
            amountInPaise: totalInPaise,
            currency: "INR",
            status: PaymentStatus.PENDING,
          },
        },
      },
      include: orderDetailInclude,
    });

    return order;
  });

  return {
    order: serializeOrder(created),
    razorpay: {
      orderId: providerOrderId,
      keyId: rzpCfg?.keyId ?? null,
      amountInPaise: serializePaise(totalInPaise),
      currency: "INR",
      mode: rzpCfg?.mode ?? "TEST",
      configured: rzpCfg !== null,
    },
    idempotentReplay: false,
  };
}

/**
 * Atomic, idempotent payment capture processor shared by verified webhooks
 * (`payment.captured` / `order.paid`) and server-verified Razorpay callbacks.
 *
 * Guarantees:
 * 1. `INSERT ... ON CONFLICT ("provider", "eventId") DO NOTHING` prevents duplicate webhook processing.
 * 2. Never double-deducts stock if order is already PAID / CONFIRMED / REFUND_REQUIRED.
 * 3. Deterministic `FOR UPDATE` row locking reserves all variants or deducts ZERO on shortage.
 * 4. On stock shortage after payment capture: sets Order = REFUND_REQUIRED & enqueues durable OutboxEvents
 *    inside the exact same PostgreSQL transaction!
 */
export async function processVerifiedPaymentCapture(params: {
  providerOrderId: string;
  providerPaymentId: string;
  method?: string | null;
  webhookEvent?: {
    eventId: string;
    eventType: string;
    payload: Record<string, unknown>;
  };
}) {
  return prisma.$transaction(async (tx) => {
    // 1. Idempotent webhook deduplication using ON CONFLICT DO NOTHING
    if (params.webhookEvent) {
      const weId = `whe_${crypto.randomUUID().replace(/-/g, "")}`;
      const inserted = await tx.$executeRaw(
        Prisma.sql`
          INSERT INTO "PaymentWebhookEvent" (
            "id", "provider", "eventId", "eventType", "payload", "createdAt"
          )
          VALUES (
            ${weId},
            'RAZORPAY',
            ${params.webhookEvent.eventId},
            ${params.webhookEvent.eventType},
            ${JSON.stringify(params.webhookEvent.payload)}::jsonb,
            NOW()
          )
          ON CONFLICT ("provider", "eventId") DO NOTHING
        `
      );
      if (Number(inserted) === 0) {
        return { duplicate: true, outcome: "DUPLICATE_WEBHOOK_IGNORED" as const };
      }
    }

    // 2. Locate Payment & Order
    const payment = await tx.payment.findUnique({
      where: {
        provider_providerOrderId: {
          provider: "RAZORPAY",
          providerOrderId: params.providerOrderId,
        },
      },
      include: {
        order: { include: { items: true } },
      },
    });

    if (!payment) {
      throw new AppError(
        "Payment record not found for Razorpay order.",
        404,
        "PAYMENT_NOT_FOUND"
      );
    }

    // Link webhook event to payment if present
    if (params.webhookEvent) {
      await tx.paymentWebhookEvent.updateMany({
        where: { provider: "RAZORPAY", eventId: params.webhookEvent.eventId },
        data: { paymentId: payment.id },
      });
    }

    const order = payment.order;

    // 3. Idempotency guard: never double-confirm or double-deduct stock
    if (
      order.paymentStatus === PaymentStatus.PAID ||
      order.status === OrderStatus.CONFIRMED ||
      order.status === OrderStatus.REFUND_REQUIRED
    ) {
      if (params.webhookEvent) {
        await tx.paymentWebhookEvent.updateMany({
          where: { provider: "RAZORPAY", eventId: params.webhookEvent.eventId },
          data: { processedAt: new Date() },
        });
      }
      return {
        duplicate: true,
        outcome: "ALREADY_PROCESSED" as const,
        orderNumber: order.orderNumber,
        orderStatus: order.status,
      };
    }

    // 4. Update Payment to PAID
    await tx.payment.update({
      where: { id: payment.id },
      data: {
        providerPaymentId: params.providerPaymentId,
        method: params.method ?? payment.method ?? "razorpay",
        status: PaymentStatus.PAID,
        rawWebhookPayload: params.webhookEvent
          ? (params.webhookEvent.payload as Prisma.InputJsonValue)
          : undefined,
      },
    });

    // 5. Attempt atomic stock reservation (all-or-nothing with FOR UPDATE)
    const reservationItems = order.items
      .filter((i): i is typeof i & { variantId: string } => Boolean(i.variantId))
      .map((i) => ({ variantId: i.variantId, quantity: i.quantity }));

    const reservation = await reserveInventoryTx(tx, reservationItems, {
      reason: InventoryChangeReason.ORDER_CONFIRMED,
      referenceId: order.orderNumber,
    });

    if (reservation.ok) {
      await tx.order.update({
        where: { id: order.id },
        data: {
          status: OrderStatus.CONFIRMED,
          paymentStatus: PaymentStatus.PAID,
        },
      });

      // Clear customer cart if order belongs to an authenticated user
      if (order.userId) {
        const userCart = await tx.cart.findUnique({
          where: { userId: order.userId },
          select: { id: true },
        });
        if (userCart) {
          await tx.cartItem.deleteMany({ where: { cartId: userCart.id } });
        }
      }

      // Durable transactional outbox event for order confirmation notification
      await enqueueOutboxEventTx(tx, {
        eventType: OutboxEventType.PAYMENT_CONFIRMED,
        aggregateType: "ORDER",
        aggregateId: order.id,
        idempotencyKey: `payment_confirmed:${order.id}`,
        payload: {
          orderId: order.id,
          orderNumber: order.orderNumber,
          customerEmail: order.customerEmail,
          totalInPaise: serializePaise(order.totalInPaise),
          providerPaymentId: params.providerPaymentId,
        },
      });

      if (params.webhookEvent) {
        await tx.paymentWebhookEvent.updateMany({
          where: { provider: "RAZORPAY", eventId: params.webhookEvent.eventId },
          data: { processedAt: new Date() },
        });
      }

      return {
        duplicate: false,
        outcome: "CONFIRMED" as const,
        orderNumber: order.orderNumber,
        orderStatus: OrderStatus.CONFIRMED,
      };
    }

    // 6. Payment succeeded BUT inventory insufficient -> ZERO stock deducted,
    //    mark Order = REFUND_REQUIRED + enqueue durable Outbox alerts!
    const shortageSummary = reservation.shortages
      .map(
        (s) =>
          `${s.sku} (requested ${s.requestedQty}, available ${s.availableQty})`
      )
      .join("; ");

    await tx.order.update({
      where: { id: order.id },
      data: {
        status: OrderStatus.REFUND_REQUIRED,
        paymentStatus: PaymentStatus.PAID,
        adminNotes: `AUTO-FLAGGED REFUND_REQUIRED: Payment captured (${params.providerPaymentId}) but stock insufficient: ${shortageSummary}`,
      },
    });

    await enqueueOutboxEventTx(tx, {
      eventType: OutboxEventType.REFUND_REQUIRED,
      aggregateType: "ORDER",
      aggregateId: order.id,
      idempotencyKey: `refund_required:${order.id}`,
      payload: {
        orderId: order.id,
        orderNumber: order.orderNumber,
        paymentId: payment.id,
        providerPaymentId: params.providerPaymentId,
        amountInPaise: serializePaise(order.totalInPaise),
        reason: `Inventory shortage after payment capture: ${shortageSummary}`,
      },
    });

    await enqueueOutboxEventTx(tx, {
      eventType: OutboxEventType.INVENTORY_SHORTAGE,
      aggregateType: "ORDER",
      aggregateId: order.id,
      idempotencyKey: `inventory_shortage:${order.id}`,
      payload: {
        orderId: order.id,
        orderNumber: order.orderNumber,
        shortages: reservation.shortages,
      },
    });

    if (params.webhookEvent) {
      await tx.paymentWebhookEvent.updateMany({
        where: { provider: "RAZORPAY", eventId: params.webhookEvent.eventId },
        data: { processedAt: new Date() },
      });
    }

    return {
      duplicate: false,
      outcome: "REFUND_REQUIRED" as const,
      orderNumber: order.orderNumber,
      orderStatus: OrderStatus.REFUND_REQUIRED,
      shortages: reservation.shortages,
    };
  });
}

/**
 * Handles `payment.failed` webhook safely with out-of-order protection:
 * If order is already PAID / CONFIRMED / REFUND_REQUIRED, ignores stale failure!
 */
export async function processWebhookPaymentFailed(params: {
  providerOrderId: string;
  providerPaymentId?: string | null;
  reason?: string | null;
  webhookEvent: {
    eventId: string;
    eventType: string;
    payload: Record<string, unknown>;
  };
}) {
  return prisma.$transaction(async (tx) => {
    const weId = `whe_${crypto.randomUUID().replace(/-/g, "")}`;
    const inserted = await tx.$executeRaw(
      Prisma.sql`
        INSERT INTO "PaymentWebhookEvent" (
          "id", "provider", "eventId", "eventType", "payload", "createdAt"
        )
        VALUES (
          ${weId},
          'RAZORPAY',
          ${params.webhookEvent.eventId},
          ${params.webhookEvent.eventType},
          ${JSON.stringify(params.webhookEvent.payload)}::jsonb,
          NOW()
        )
        ON CONFLICT ("provider", "eventId") DO NOTHING
      `
    );
    if (Number(inserted) === 0) {
      return { duplicate: true, outcome: "DUPLICATE_WEBHOOK_IGNORED" as const };
    }

    const payment = await tx.payment.findUnique({
      where: {
        provider_providerOrderId: {
          provider: "RAZORPAY",
          providerOrderId: params.providerOrderId,
        },
      },
      include: { order: true },
    });

    if (!payment) {
      return { duplicate: false, outcome: "PAYMENT_NOT_FOUND" as const };
    }

    await tx.paymentWebhookEvent.updateMany({
      where: { provider: "RAZORPAY", eventId: params.webhookEvent.eventId },
      data: { paymentId: payment.id, processedAt: new Date() },
    });

    // Out-of-order protection: NEVER downgrade a PAID/CONFIRMED/REFUND_REQUIRED order
    if (
      payment.status === PaymentStatus.PAID ||
      payment.order.paymentStatus === PaymentStatus.PAID ||
      payment.order.status === OrderStatus.CONFIRMED ||
      payment.order.status === OrderStatus.REFUND_REQUIRED
    ) {
      return { duplicate: false, outcome: "STALE_FAILURE_IGNORED" as const };
    }

    await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: PaymentStatus.FAILED,
        providerPaymentId: params.providerPaymentId ?? payment.providerPaymentId,
        rawWebhookPayload: params.webhookEvent.payload as Prisma.InputJsonValue,
      },
    });

    await tx.order.update({
      where: { id: payment.orderId },
      data: { paymentStatus: PaymentStatus.FAILED },
    });

    await enqueueOutboxEventTx(tx, {
      eventType: OutboxEventType.PAYMENT_FAILED,
      aggregateType: "ORDER",
      aggregateId: payment.orderId,
      idempotencyKey: `payment_failed:${payment.id}:${params.webhookEvent.eventId}`,
      payload: {
        orderId: payment.orderId,
        orderNumber: payment.order.orderNumber,
        reason: params.reason ?? "Payment failed at gateway",
      },
    });

    return { duplicate: false, outcome: "PAYMENT_MARKED_FAILED" as const };
  });
}

/**
 * Verifies Razorpay Checkout callback signature server-side and triggers atomic capture.
 */
export async function verifyAndConfirmRazorpayPayment(
  input: unknown,
  secretOverride?: string
) {
  const data = verifyRazorpayPaymentSchema.parse(input);

  const valid = verifyRazorpayCheckoutSignature({
    razorpayOrderId: data.razorpayOrderId,
    razorpayPaymentId: data.razorpayPaymentId,
    signature: data.razorpaySignature,
    secretOverride,
  });

  if (!valid) {
    throw new AppError(
      "Invalid payment signature.",
      401,
      "INVALID_PAYMENT_SIGNATURE"
    );
  }

  return processVerifiedPaymentCapture({
    providerOrderId: data.razorpayOrderId,
    providerPaymentId: data.razorpayPaymentId,
  });
}

/**
 * Customer order cancellation with strict ownership check, stock restoration,
 * and automatic REFUND_REQUIRED outbox enqueue if the order was already PAID.
 */
export async function cancelCustomerOrder(params: {
  userId: string;
  orderNumber: string;
  input?: unknown;
}) {
  const parsed = cancelOrderSchema.parse(params.input ?? {});

  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findFirst({
      where: { orderNumber: params.orderNumber, userId: params.userId },
      include: { items: true, payments: true },
    });

    if (!order) {
      throw new AppError("Order not found.", 404, "ORDER_NOT_FOUND");
    }

    if (
      order.status !== OrderStatus.PENDING_PAYMENT &&
      order.status !== OrderStatus.CONFIRMED
    ) {
      throw new AppError(
        `Orders in status ${order.status} cannot be cancelled online.`,
        409,
        "ORDER_NOT_CANCELLABLE"
      );
    }

    // Restore stock if order was already CONFIRMED (stock had been reserved)
    if (order.status === OrderStatus.CONFIRMED) {
      for (const item of order.items) {
        if (!item.variantId) continue;
        const updatedVar = await tx.productVariant.update({
          where: { id: item.variantId },
          data: { stockQty: { increment: item.quantity } },
          select: { id: true, stockQty: true },
        });
        await tx.inventoryLog.create({
          data: {
            variantId: item.variantId,
            changeQty: item.quantity,
            balanceAfterQty: updatedVar.stockQty,
            reason: InventoryChangeReason.ORDER_CANCELLED,
            referenceId: order.orderNumber,
            createdById: params.userId,
          },
        });
      }
    }

    const wasPaid = order.paymentStatus === PaymentStatus.PAID;
    const nextStatus = wasPaid
      ? OrderStatus.REFUND_REQUIRED
      : OrderStatus.CANCELLED;

    const updatedOrder = await tx.order.update({
      where: { id: order.id },
      data: {
        status: nextStatus,
        adminNotes: parsed.reason
          ? `Customer cancelled: ${parsed.reason}`
          : "Cancelled by customer",
      },
      include: orderDetailInclude,
    });

    await enqueueOutboxEventTx(tx, {
      eventType: wasPaid
        ? OutboxEventType.REFUND_REQUIRED
        : OutboxEventType.ORDER_CANCELLED,
      aggregateType: "ORDER",
      aggregateId: order.id,
      idempotencyKey: `order_cancel:${order.id}`,
      payload: {
        orderId: order.id,
        orderNumber: order.orderNumber,
        wasPaid,
        reason: parsed.reason ?? "Customer cancellation",
      },
    });

    return serializeOrder(updatedOrder);
  });
}

/**
 * Admin-initiated idempotent Razorpay Test-Mode refund workflow.
 * Never initiates live refunds when RAZORPAY_ALLOW_LIVE !== "true".
 */
export async function initiateAdminRefund(params: {
  orderId: string;
  adminUserId: string;
  input: unknown;
  skipRemoteCall?: boolean;
}) {
  const data = adminRefundSchema.parse(params.input);

  const order = await prisma.order.findUnique({
    where: { id: params.orderId },
    include: {
      payments: { where: { status: PaymentStatus.PAID }, take: 1 },
      refunds: true,
    },
  });

  if (!order) {
    throw new AppError("Order not found.", 404, "ORDER_NOT_FOUND");
  }

  const paidPayment = order.payments[0];
  if (!paidPayment || !paidPayment.providerPaymentId) {
    throw new AppError(
      "No captured paid payment found for this order.",
      409,
      "REFUND_INELIGIBLE"
    );
  }

  const amountInPaise = data.amountINR
    ? BigInt(Math.round(data.amountINR * 100))
    : paidPayment.amountInPaise;

  if (amountInPaise > paidPayment.amountInPaise) {
    throw new AppError(
      "Refund amount cannot exceed captured payment amount.",
      400,
      "REFUND_EXCEEDS_PAYMENT"
    );
  }

  const idempotencyKey =
    data.idempotencyKey ?? `refund:${order.id}:${paidPayment.id}:${amountInPaise.toString()}`;

  // Duplicate refund protection
  const existingRefund = await prisma.refund.findUnique({
    where: { idempotencyKey },
  });
  if (existingRefund) {
    return {
      refund: {
        id: existingRefund.id,
        status: existingRefund.status,
        amountInPaise: serializePaise(existingRefund.amountInPaise),
        providerRefundId: existingRefund.providerRefundId,
      },
      duplicate: true,
    };
  }

  // Create PENDING refund first (audit record before remote call)
  const refundRecord = await prisma.refund.create({
    data: {
      paymentId: paidPayment.id,
      orderId: order.id,
      idempotencyKey,
      provider: "RAZORPAY",
      amountInPaise,
      reason: data.reason,
      status: RefundStatus.PROCESSING,
      initiatedById: params.adminUserId,
    },
  });

  const rzpCfg = getRazorpayConfig();
  if (rzpCfg && !params.skipRemoteCall) {
    const rzpRefund = await createRazorpayRefund({
      providerPaymentId: paidPayment.providerPaymentId,
      amountInPaise,
      receipt: order.orderNumber,
      notes: { reason: data.reason, orderNumber: order.orderNumber },
    });

    const updated = await prisma.refund.update({
      where: { id: refundRecord.id },
      data: {
        providerRefundId: rzpRefund.id,
        status:
          rzpRefund.status === "processed"
            ? RefundStatus.PROCESSED
            : RefundStatus.PROCESSING,
        rawResponse: rzpRefund as unknown as Prisma.InputJsonValue,
      },
    });

    return {
      refund: {
        id: updated.id,
        status: updated.status,
        amountInPaise: serializePaise(updated.amountInPaise),
        providerRefundId: updated.providerRefundId,
      },
      duplicate: false,
    };
  }

  return {
    refund: {
      id: refundRecord.id,
      status: refundRecord.status,
      amountInPaise: serializePaise(refundRecord.amountInPaise),
      providerRefundId: refundRecord.providerRefundId,
    },
    duplicate: false,
  };
}

/**
 * Handles `refund.processed` / `refund.failed` webhooks idempotently.
 */
export async function processWebhookRefundEvent(params: {
  providerPaymentId: string;
  providerRefundId: string;
  succeeded: boolean;
  webhookEvent: {
    eventId: string;
    eventType: string;
    payload: Record<string, unknown>;
  };
}) {
  return prisma.$transaction(async (tx) => {
    const weId = `whe_${crypto.randomUUID().replace(/-/g, "")}`;
    const inserted = await tx.$executeRaw(
      Prisma.sql`
        INSERT INTO "PaymentWebhookEvent" (
          "id", "provider", "eventId", "eventType", "payload", "createdAt"
        )
        VALUES (
          ${weId},
          'RAZORPAY',
          ${params.webhookEvent.eventId},
          ${params.webhookEvent.eventType},
          ${JSON.stringify(params.webhookEvent.payload)}::jsonb,
          NOW()
        )
        ON CONFLICT ("provider", "eventId") DO NOTHING
      `
    );
    if (Number(inserted) === 0) {
      return { duplicate: true, outcome: "DUPLICATE_WEBHOOK_IGNORED" as const };
    }

    const payment = await tx.payment.findUnique({
      where: {
        provider_providerPaymentId: {
          provider: "RAZORPAY",
          providerPaymentId: params.providerPaymentId,
        },
      },
      include: { order: true, refunds: { orderBy: { createdAt: "desc" }, take: 1 } },
    });

    if (!payment) {
      return { duplicate: false, outcome: "PAYMENT_NOT_FOUND" as const };
    }

    const existingRefund = payment.refunds[0];
    if (existingRefund) {
      await tx.refund.update({
        where: { id: existingRefund.id },
        data: {
          providerRefundId: params.providerRefundId,
          status: params.succeeded ? RefundStatus.PROCESSED : RefundStatus.FAILED,
          rawResponse: params.webhookEvent.payload as Prisma.InputJsonValue,
        },
      });
    } else {
      await tx.refund.create({
        data: {
          paymentId: payment.id,
          orderId: payment.orderId,
          idempotencyKey: `webhook_refund:${params.providerRefundId}`,
          provider: "RAZORPAY",
          providerRefundId: params.providerRefundId,
          amountInPaise: payment.amountInPaise,
          reason: "Reconciled from Razorpay refund webhook",
          status: params.succeeded ? RefundStatus.PROCESSED : RefundStatus.FAILED,
          rawResponse: params.webhookEvent.payload as Prisma.InputJsonValue,
        },
      });
    }

    if (params.succeeded) {
      await tx.payment.update({
        where: { id: payment.id },
        data: { status: PaymentStatus.REFUNDED },
      });
      await tx.order.update({
        where: { id: payment.orderId },
        data: {
          paymentStatus: PaymentStatus.REFUNDED,
          status: OrderStatus.CANCELLED,
        },
      });
      await enqueueOutboxEventTx(tx, {
        eventType: OutboxEventType.REFUND_COMPLETED,
        aggregateType: "ORDER",
        aggregateId: payment.orderId,
        idempotencyKey: `refund_completed:${params.providerRefundId}`,
        payload: {
          orderId: payment.orderId,
          orderNumber: payment.order.orderNumber,
          providerRefundId: params.providerRefundId,
        },
      });
    }

    await tx.paymentWebhookEvent.updateMany({
      where: { provider: "RAZORPAY", eventId: params.webhookEvent.eventId },
      data: { paymentId: payment.id, processedAt: new Date() },
    });

    return {
      duplicate: false,
      outcome: params.succeeded
        ? ("REFUND_PROCESSED" as const)
        : ("REFUND_FAILED" as const),
    };
  });
}

// ============================================================================
// CUSTOMER & ADMIN ORDER QUERIES
// ============================================================================

export async function listCustomerOrders(userId: string) {
  const orders = await prisma.order.findMany({
    where: { userId },
    include: orderDetailInclude,
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return orders.map(serializeOrder);
}

export async function getCustomerOrderDetail(
  userId: string,
  orderNumber: string
) {
  const order = await prisma.order.findFirst({
    where: { orderNumber, userId },
    include: orderDetailInclude,
  });
  if (!order) {
    throw new AppError("Order not found.", 404, "ORDER_NOT_FOUND");
  }
  return serializeOrder(order);
}

export async function listAdminOrders(filter?: { status?: string; q?: string }) {
  const where: Prisma.OrderWhereInput = {};
  if (filter?.status && filter.status !== "all") {
    where.status = filter.status as OrderStatus;
  }
  if (filter?.q) {
    where.OR = [
      { orderNumber: { contains: filter.q, mode: "insensitive" } },
      { customerEmail: { contains: filter.q, mode: "insensitive" } },
      { customerPhone: { contains: filter.q, mode: "insensitive" } },
    ];
  }

  const orders = await prisma.order.findMany({
    where,
    include: orderDetailInclude,
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return orders.map(serializeOrder);
}

export async function getAdminOrderDetail(orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: orderDetailInclude,
  });
  if (!order) {
    throw new AppError("Order not found.", 404, "ORDER_NOT_FOUND");
  }
  return serializeOrder(order);
}

export async function updateAdminOrder(orderId: string, input: unknown) {
  const data = adminUpdateOrderSchema.parse(input);

  const updated = await prisma.$transaction(async (tx) => {
    const existing = await tx.order.findUnique({ where: { id: orderId } });
    if (!existing) {
      throw new AppError("Order not found.", 404, "ORDER_NOT_FOUND");
    }

    await tx.order.update({
      where: { id: orderId },
      data: {
        ...(data.status ? { status: data.status as OrderStatus } : {}),
        ...(data.adminNotes !== undefined ? { adminNotes: data.adminNotes } : {}),
      },
    });

    if (
      data.courierName !== undefined ||
      data.trackingNumber !== undefined ||
      data.trackingUrl !== undefined
    ) {
      await tx.shipment.upsert({
        where: { orderId },
        update: {
          courierName: data.courierName ?? undefined,
          trackingNumber: data.trackingNumber ?? undefined,
          trackingUrl: data.trackingUrl ?? undefined,
          ...(data.status === "SHIPPED" ? { shippedAt: new Date() } : {}),
          ...(data.status === "DELIVERED" ? { deliveredAt: new Date() } : {}),
        },
        create: {
          orderId,
          courierName: data.courierName ?? null,
          trackingNumber: data.trackingNumber ?? null,
          trackingUrl: data.trackingUrl ?? null,
          shippedAt: data.status === "SHIPPED" ? new Date() : null,
          deliveredAt: data.status === "DELIVERED" ? new Date() : null,
        },
      });
    }

    return tx.order.findUniqueOrThrow({
      where: { id: orderId },
      include: orderDetailInclude,
    });
  });

  return serializeOrder(updated);
}
