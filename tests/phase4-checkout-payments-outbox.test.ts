import crypto from "crypto";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import {
  OrderStatus,
  OutboxEventType,
  OutboxStatus,
  PaymentStatus,
  ProductStatus,
  RefundStatus,
  Role,
} from "@prisma/client";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/auth/password";
import {
  createCheckoutOrder,
  verifyAndConfirmRazorpayPayment,
  processVerifiedPaymentCapture,
  processWebhookPaymentFailed,
  cancelCustomerOrder,
  initiateAdminRefund,
  processWebhookRefundEvent,
  getCustomerOrderDetail,
  updateAdminOrder,
} from "@/lib/orders/service";
import {
  verifyRazorpayCheckoutSignature,
  verifyRazorpayWebhookSignature,
  getRazorpayConfig,
} from "@/lib/payments/razorpay";
import { processPendingOutboxEvents } from "@/lib/outbox/service";

const TEST_TAG = `p4-${Date.now()}`;
const TEST_SECRET = "test_rzp_secret_unit_only_123456";
const TEST_WEBHOOK_SECRET = "test_rzp_webhook_secret_123456";

let customerAId = "";
let customerBId = "";
let adminId = "";
let categoryId = "";
let productId = "";
let variantId = "";

const createdOrderIds: string[] = [];

function signCheckout(orderId: string, paymentId: string, secret = TEST_SECRET) {
  return crypto
    .createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
}

function signWebhook(rawBody: string, secret = TEST_WEBHOOK_SECRET) {
  return crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
}

async function seedCartForUser(userId: string, vId: string, qty: number) {
  const existing = await prisma.cart.findFirst({ where: { userId } });
  const cart =
    existing ??
    (await prisma.cart.create({
      data: { userId },
    }));
  await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
  await prisma.cartItem.create({
    data: {
      cartId: cart.id,
      variantId: vId,
      quantity: qty,
    },
  });
}

const sampleAddress = {
  fullName: "Ananya Sharma",
  phone: "9876543210",
  line1: "42 Heritage Enclave, Civil Lines",
  city: "Jaipur",
  state: "Rajasthan",
  pincode: "302006",
};

describe("Phase 4 — Checkout, Razorpay Test Mode, Inventory, Refunds & Durable Outbox", () => {
  beforeAll(async () => {
    const pwHash = await hashPassword("StrongPass@2026!");

    const [custA, custB, existingAdmin, cat] = await Promise.all([
      prisma.user.create({
        data: {
          name: "Phase4 Customer A",
          email: `${TEST_TAG}-a@example.com`,
          passwordHash: pwHash,
          role: Role.CUSTOMER,
        },
      }),
      prisma.user.create({
        data: {
          name: "Phase4 Customer B",
          email: `${TEST_TAG}-b@example.com`,
          passwordHash: pwHash,
          role: Role.CUSTOMER,
        },
      }),
      prisma.user.findFirst({ where: { role: Role.ADMIN } }),
      prisma.category.findFirst({ where: { isActive: true } }),
    ]);

    customerAId = custA.id;
    customerBId = custB.id;
    adminId = existingAdmin?.id ?? custA.id;

    if (!cat) {
      throw new Error("Expected seeded active category in Neon dev database.");
    }
    categoryId = cat.id;

    const product = await prisma.product.create({
      data: {
        title: `Phase4 Royal Ring ${TEST_TAG}`,
        slug: `phase4-royal-ring-${TEST_TAG}`,
        description: "Test product for Phase 4 checkout & payment verification.",
        categoryId,
        status: ProductStatus.ACTIVE,
        variants: {
          create: {
            sku: `SKU-${TEST_TAG}`,
            name: "18K Gold Plated",
            priceInPaise: BigInt(129900),
            stockQty: 2,
            isDefault: true,
            isActive: true,
          },
        },
      },
      include: { variants: true },
    });

    productId = product.id;
    variantId = product.variants[0].id;
  });

  afterAll(async () => {
    // Clean up all test records cleanly in dependency order
    if (createdOrderIds.length > 0) {
      await prisma.outboxEvent.deleteMany({
        where: { aggregateId: { in: createdOrderIds } },
      });
      await prisma.refund.deleteMany({
        where: { orderId: { in: createdOrderIds } },
      });
      const payments = await prisma.payment.findMany({
        where: { orderId: { in: createdOrderIds } },
        select: { id: true },
      });
      const paymentIds = payments.map((p) => p.id);
      if (paymentIds.length > 0) {
        await prisma.paymentWebhookEvent.deleteMany({
          where: { paymentId: { in: paymentIds } },
        });
      }
      await prisma.paymentWebhookEvent.deleteMany({
        where: { eventId: { startsWith: `evt_${TEST_TAG}` } },
      });
      await prisma.payment.deleteMany({
        where: { orderId: { in: createdOrderIds } },
      });
      await prisma.shipment.deleteMany({
        where: { orderId: { in: createdOrderIds } },
      });
      await prisma.orderItem.deleteMany({
        where: { orderId: { in: createdOrderIds } },
      });
      await prisma.order.deleteMany({
        where: { id: { in: createdOrderIds } },
      });
    }

    if (variantId) {
      await prisma.inventoryLog.deleteMany({
        where: { variantId },
      });
      await prisma.cartItem.deleteMany({
        where: { variantId },
      });
    }
    if (productId) {
      await prisma.productVariant.deleteMany({ where: { productId } });
      await prisma.product.deleteMany({ where: { id: productId } });
    }
    if (customerAId || customerBId) {
      const uids = [customerAId, customerBId].filter(Boolean);
      await prisma.cart.deleteMany({ where: { userId: { in: uids } } });
      await prisma.user.deleteMany({ where: { id: { in: uids } } });
    }
  });

  it("1. Hard-blocks Razorpay LIVE keys unless RAZORPAY_ALLOW_LIVE is explicitly true", () => {
    const prevKey = process.env.RAZORPAY_KEY_ID;
    const prevSecret = process.env.RAZORPAY_KEY_SECRET;
    const prevAllow = process.env.RAZORPAY_ALLOW_LIVE;
    try {
      process.env.RAZORPAY_KEY_ID = "rzp_live_forbidden123";
      process.env.RAZORPAY_KEY_SECRET = "secret_123";
      process.env.RAZORPAY_ALLOW_LIVE = "false";

      expect(() => getRazorpayConfig()).toThrow(/LIVE keys are blocked/i);
    } finally {
      if (prevKey === undefined) delete process.env.RAZORPAY_KEY_ID;
      else process.env.RAZORPAY_KEY_ID = prevKey;
      if (prevSecret === undefined) delete process.env.RAZORPAY_KEY_SECRET;
      else process.env.RAZORPAY_KEY_SECRET = prevSecret;
      if (prevAllow === undefined) delete process.env.RAZORPAY_ALLOW_LIVE;
      else process.env.RAZORPAY_ALLOW_LIVE = prevAllow;
    }
  });

  it("2. Rejects tampered Razorpay checkout & webhook HMAC signatures", () => {
    const validCheckoutSig = signCheckout("order_test_1", "pay_test_1");
    expect(
      verifyRazorpayCheckoutSignature({
        razorpayOrderId: "order_test_1",
        razorpayPaymentId: "pay_test_1",
        signature: validCheckoutSig,
        secretOverride: TEST_SECRET,
      })
    ).toBe(true);

    expect(
      verifyRazorpayCheckoutSignature({
        razorpayOrderId: "order_test_1",
        razorpayPaymentId: "pay_test_1",
        signature: "0".repeat(64),
        secretOverride: TEST_SECRET,
      })
    ).toBe(false);

    const rawBody = JSON.stringify({ event: "payment.captured" });
    const validHookSig = signWebhook(rawBody);
    expect(
      verifyRazorpayWebhookSignature({
        rawBody,
        signatureHeader: validHookSig,
        webhookSecretOverride: TEST_WEBHOOK_SECRET,
      })
    ).toBe(true);
    expect(
      verifyRazorpayWebhookSignature({
        rawBody: rawBody + " ",
        signatureHeader: validHookSig,
        webhookSecretOverride: TEST_WEBHOOK_SECRET,
      })
    ).toBe(false);
  });

  it("3. Creates server-calculated order and prevents duplicate orders via idempotencyKey", async () => {
    await seedCartForUser(customerAId, variantId, 1);
    const idemKey = `idem_${TEST_TAG}_order1`;

    const first = await createCheckoutOrder({
      identity: { userId: customerAId },
      userEmail: `${TEST_TAG}-a@example.com`,
      input: {
        idempotencyKey: idemKey,
        shippingAddress: sampleAddress,
        giftWrap: true,
      },
    });
    createdOrderIds.push(first.order.id);

    expect(first.idempotentReplay).toBe(false);
    expect(first.order.status).toBe(OrderStatus.PENDING_PAYMENT);
    expect(first.order.paymentStatus).toBe(PaymentStatus.PENDING);
    // 1299 + 49 giftWrap = 1348 (free shipping >= 999)
    expect(first.order.totalINR).toBe(1348);

    // Replay same idempotencyKey -> returns exact same order without creating duplicate
    const replay = await createCheckoutOrder({
      identity: { userId: customerAId },
      userEmail: `${TEST_TAG}-a@example.com`,
      input: {
        idempotencyKey: idemKey,
        shippingAddress: sampleAddress,
        giftWrap: true,
      },
    });

    expect(replay.idempotentReplay).toBe(true);
    expect(replay.order.orderNumber).toBe(first.order.orderNumber);
    expect(replay.order.id).toBe(first.order.id);
  });

  it("4. Rejects invalid payment signature on verify, then confirms valid payment & reserves stock atomically", async () => {
    const orderId = createdOrderIds[0];
    const order = await prisma.order.findUniqueOrThrow({
      where: { id: orderId },
      include: { payments: true },
    });
    const rzpOrderId = order.payments[0].providerOrderId!;
    const rzpPayId = `pay_${TEST_TAG}_ok1`;

    // Invalid signature -> 401 and stock remains 2
    await expect(
      verifyAndConfirmRazorpayPayment(
        {
          orderNumber: order.orderNumber,
          razorpayOrderId: rzpOrderId,
          razorpayPaymentId: rzpPayId,
          razorpaySignature: "a".repeat(64),
        },
        TEST_SECRET
      )
    ).rejects.toThrow(/Invalid payment signature/i);

    const stockBefore = await prisma.productVariant.findUniqueOrThrow({
      where: { id: variantId },
    });
    expect(stockBefore.stockQty).toBe(2);

    // Valid signature -> CONFIRMED, PAID, stock decremented 2 -> 1, Outbox(PAYMENT_CONFIRMED)
    const validSig = signCheckout(rzpOrderId, rzpPayId);
    const verified = await verifyAndConfirmRazorpayPayment(
      {
        orderNumber: order.orderNumber,
        razorpayOrderId: rzpOrderId,
        razorpayPaymentId: rzpPayId,
        razorpaySignature: validSig,
      },
      TEST_SECRET
    );

    expect(verified.outcome).toBe("CONFIRMED");
    expect(verified.orderStatus).toBe(OrderStatus.CONFIRMED);

    const stockAfter = await prisma.productVariant.findUniqueOrThrow({
      where: { id: variantId },
    });
    expect(stockAfter.stockQty).toBe(1);

    const outbox = await prisma.outboxEvent.findFirst({
      where: {
        aggregateId: orderId,
        eventType: OutboxEventType.PAYMENT_CONFIRMED,
      },
    });
    expect(outbox).not.toBeNull();
  });

  it("5. Ignores duplicate payment.captured webhook & out-of-order payment.failed webhook without double stock deduction", async () => {
    const orderId = createdOrderIds[0];
    const order = await prisma.order.findUniqueOrThrow({
      where: { id: orderId },
      include: { payments: true },
    });
    const rzpOrderId = order.payments[0].providerOrderId!;
    const rzpPayId = order.payments[0].providerPaymentId!;

    // Duplicate webhook #1 (already paid)
    const dup1 = await processVerifiedPaymentCapture({
      providerOrderId: rzpOrderId,
      providerPaymentId: rzpPayId,
      webhookEvent: {
        eventId: `evt_${TEST_TAG}_cap_1`,
        eventType: "payment.captured",
        payload: { test: true },
      },
    });
    expect(dup1.outcome).toBe("ALREADY_PROCESSED");

    // Exact same webhook eventId replayed -> ON CONFLICT DO NOTHING
    const dup2 = await processVerifiedPaymentCapture({
      providerOrderId: rzpOrderId,
      providerPaymentId: rzpPayId,
      webhookEvent: {
        eventId: `evt_${TEST_TAG}_cap_1`,
        eventType: "payment.captured",
        payload: { test: true },
      },
    });
    expect(dup2.duplicate).toBe(true);
    expect(dup2.outcome).toBe("DUPLICATE_WEBHOOK_IGNORED");

    // Out-of-order stale payment.failed webhook -> MUST NOT downgrade CONFIRMED/PAID order
    const staleFail = await processWebhookPaymentFailed({
      providerOrderId: rzpOrderId,
      providerPaymentId: rzpPayId,
      reason: "Late failure event",
      webhookEvent: {
        eventId: `evt_${TEST_TAG}_stale_fail`,
        eventType: "payment.failed",
        payload: { test: true },
      },
    });
    expect(staleFail.outcome).toBe("STALE_FAILURE_IGNORED");

    const refreshed = await prisma.order.findUniqueOrThrow({
      where: { id: orderId },
    });
    expect(refreshed.status).toBe(OrderStatus.CONFIRMED);
    expect(refreshed.paymentStatus).toBe(PaymentStatus.PAID);

    // Stock still 1 (never double-deducted)
    const variant = await prisma.productVariant.findUniqueOrThrow({
      where: { id: variantId },
    });
    expect(variant.stockQty).toBe(1);
  });

  it("6. Handles failed payment webhook cleanly on an unpaid order", async () => {
    await seedCartForUser(customerBId, variantId, 1);
    const created = await createCheckoutOrder({
      identity: { userId: customerBId },
      userEmail: `${TEST_TAG}-b@example.com`,
      input: {
        idempotencyKey: `idem_${TEST_TAG}_fail_order`,
        shippingAddress: sampleAddress,
      },
    });
    createdOrderIds.push(created.order.id);

    const payment = await prisma.payment.findFirstOrThrow({
      where: { orderId: created.order.id },
    });

    const failed = await processWebhookPaymentFailed({
      providerOrderId: payment.providerOrderId!,
      providerPaymentId: `pay_${TEST_TAG}_failed`,
      reason: "Insufficient funds",
      webhookEvent: {
        eventId: `evt_${TEST_TAG}_fail_1`,
        eventType: "payment.failed",
        payload: { error: "BAD_REQUEST_ERROR" },
      },
    });
    expect(failed.outcome).toBe("PAYMENT_MARKED_FAILED");

    const refreshed = await prisma.order.findUniqueOrThrow({
      where: { id: created.order.id },
    });
    expect(refreshed.paymentStatus).toBe(PaymentStatus.FAILED);

    // Refund on unpaid/failed order must be rejected
    await expect(
      initiateAdminRefund({
        orderId: created.order.id,
        adminUserId: adminId,
        input: { reason: "Should fail because not paid" },
        skipRemoteCall: true,
      })
    ).rejects.toThrow(/No captured paid payment/i);
  });

  it("7. Handles concurrent purchase & payment-success with zero stock -> REFUND_REQUIRED + Outbox alerts", async () => {
    // Current stock is 1. Both Customer A and Customer B create orders for qty=1.
    await seedCartForUser(customerAId, variantId, 1);
    await seedCartForUser(customerBId, variantId, 1);

    const [orderA, orderB] = await Promise.all([
      createCheckoutOrder({
        identity: { userId: customerAId },
        userEmail: `${TEST_TAG}-a@example.com`,
        input: {
          idempotencyKey: `idem_${TEST_TAG}_race_A`,
          shippingAddress: sampleAddress,
        },
      }),
      createCheckoutOrder({
        identity: { userId: customerBId },
        userEmail: `${TEST_TAG}-b@example.com`,
        input: {
          idempotencyKey: `idem_${TEST_TAG}_race_B`,
          shippingAddress: sampleAddress,
        },
      }),
    ]);
    createdOrderIds.push(orderA.order.id, orderB.order.id);

    const [payA, payB] = await Promise.all([
      prisma.payment.findFirstOrThrow({ where: { orderId: orderA.order.id } }),
      prisma.payment.findFirstOrThrow({ where: { orderId: orderB.order.id } }),
    ]);

    // Both payments capture concurrently via webhooks!
    const [resA, resB] = await Promise.all([
      processVerifiedPaymentCapture({
        providerOrderId: payA.providerOrderId!,
        providerPaymentId: `pay_${TEST_TAG}_race_A`,
        webhookEvent: {
          eventId: `evt_${TEST_TAG}_race_A`,
          eventType: "payment.captured",
          payload: { race: "A" },
        },
      }),
      processVerifiedPaymentCapture({
        providerOrderId: payB.providerOrderId!,
        providerPaymentId: `pay_${TEST_TAG}_race_B`,
        webhookEvent: {
          eventId: `evt_${TEST_TAG}_race_B`,
          eventType: "payment.captured",
          payload: { race: "B" },
        },
      }),
    ]);

    const outcomes = [resA.outcome, resB.outcome].sort();
    expect(outcomes).toEqual(["CONFIRMED", "REFUND_REQUIRED"]);

    // Stock MUST be exactly 0 (never negative!)
    const variant = await prisma.productVariant.findUniqueOrThrow({
      where: { id: variantId },
    });
    expect(variant.stockQty).toBe(0);

    // The losing order must have durable REFUND_REQUIRED + INVENTORY_SHORTAGE outbox events
    const refundOrderId =
      resA.outcome === "REFUND_REQUIRED" ? orderA.order.id : orderB.order.id;
    const outboxEvents = await prisma.outboxEvent.findMany({
      where: { aggregateId: refundOrderId },
    });
    const types = outboxEvents.map((e) => e.eventType);
    expect(types).toContain(OutboxEventType.REFUND_REQUIRED);
    expect(types).toContain(OutboxEventType.INVENTORY_SHORTAGE);
  });

  it("8. Customer cancellation restores stock, records InventoryLog, and flags paid order REFUND_REQUIRED", async () => {
    const orderId = createdOrderIds[0];
    const order = await prisma.order.findUniqueOrThrow({
      where: { id: orderId },
    });

    const cancelled = await cancelCustomerOrder({
      userId: customerAId,
      orderNumber: order.orderNumber,
      reason: "Changed mind before dispatch",
    });

    expect(cancelled.status).toBe(OrderStatus.REFUND_REQUIRED);

    // Stock restored from 0 -> 1
    const variant = await prisma.productVariant.findUniqueOrThrow({
      where: { id: variantId },
    });
    expect(variant.stockQty).toBe(1);
  });

  it("9. Idempotent test-mode refund workflow + refund.processed webhook reconciliation", async () => {
    const orderId = createdOrderIds[0];
    const payment = await prisma.payment.findFirstOrThrow({
      where: { orderId },
    });

    const r1 = await initiateAdminRefund({
      orderId,
      adminUserId: adminId,
      input: {
        reason: "Customer cancelled paid order",
        idempotencyKey: `ref_${TEST_TAG}_1`,
      },
      skipRemoteCall: true,
    });
    expect(r1.duplicate).toBe(false);
    expect(r1.refund.status).toBe(RefundStatus.PROCESSING);

    // Duplicate refund prevented
    const r2 = await initiateAdminRefund({
      orderId,
      adminUserId: adminId,
      input: {
        reason: "Duplicate click",
        idempotencyKey: `ref_${TEST_TAG}_1`,
      },
      skipRemoteCall: true,
    });
    expect(r2.duplicate).toBe(true);
    expect(r2.refund.id).toBe(r1.refund.id);

    // Reconcile via refund.processed webhook
    const hookRes = await processWebhookRefundEvent({
      providerPaymentId: payment.providerPaymentId!,
      providerRefundId: `rfnd_${TEST_TAG}_done`,
      succeeded: true,
      webhookEvent: {
        eventId: `evt_${TEST_TAG}_rfnd_1`,
        eventType: "refund.processed",
        payload: { status: "processed" },
      },
    });
    expect(hookRes.outcome).toBe("REFUND_PROCESSED");

    const updatedOrder = await prisma.order.findUniqueOrThrow({
      where: { id: orderId },
    });
    expect(updatedOrder.paymentStatus).toBe(PaymentStatus.REFUNDED);
    expect(updatedOrder.status).toBe(OrderStatus.CANCELLED);
  });

  it("10. Durable outbox retries after failure and recovers cleanly", async () => {
    const orderId = createdOrderIds[0];
    const ev = await prisma.outboxEvent.findFirstOrThrow({
      where: {
        aggregateId: orderId,
        eventType: OutboxEventType.REFUND_COMPLETED,
      },
    });

    // Ensure event is immediately due regardless of local/Neon clock skew
    await prisma.outboxEvent.update({
      where: { id: ev.id },
      data: { nextRetryAt: new Date(Date.now() - 5000) },
    });

    // Simulate transient crash/failure on first attempt
    const failRun = await processPendingOutboxEvents({
      limit: 50,
      handler: async (item) => {
        if (item.id === ev.id) {
          throw new Error("Simulated transient notification outage");
        }
      },
    });
    expect(failRun.failedCount).toBeGreaterThanOrEqual(1);

    const afterFail = await prisma.outboxEvent.findUniqueOrThrow({
      where: { id: ev.id },
    });
    expect(afterFail.status).toBe(OutboxStatus.FAILED);
    expect(afterFail.attempts).toBe(1);

    // Move nextRetryAt into the past and retry -> recovers to PROCESSED
    await prisma.outboxEvent.update({
      where: { id: ev.id },
      data: { nextRetryAt: new Date(Date.now() - 1000) },
    });

    const recoverRun = await processPendingOutboxEvents({
      limit: 50,
      handler: async () => {
        // Succeeds on retry
      },
    });
    expect(recoverRun.processedCount).toBeGreaterThanOrEqual(1);

    const afterRecover = await prisma.outboxEvent.findUniqueOrThrow({
      where: { id: ev.id },
    });
    expect(afterRecover.status).toBe(OutboxStatus.PROCESSED);
    expect(afterRecover.attempts).toBe(2);
    expect(afterRecover.processedAt).not.toBeNull();
  });

  it("11. Enforces customer order isolation and admin shipment/status management", async () => {
    const orderId = createdOrderIds[0];
    const order = await prisma.order.findUniqueOrThrow({
      where: { id: orderId },
    });

    // Customer A can view own order
    const own = await getCustomerOrderDetail(customerAId, order.orderNumber);
    expect(own.orderNumber).toBe(order.orderNumber);

    // Customer B CANNOT view Customer A's order
    await expect(
      getCustomerOrderDetail(customerBId, order.orderNumber)
    ).rejects.toThrow(/Order not found/i);

    // Admin updates shipment tracking
    const updated = await updateAdminOrder(orderId, {
      courierName: "Delhivery",
      trackingNumber: `AWB-${TEST_TAG}`,
      adminNotes: "Verified in Phase 4 integration test",
    });
    expect(updated.shipment?.courierName).toBe("Delhivery");
    expect(updated.shipment?.trackingNumber).toBe(`AWB-${TEST_TAG}`);
  });
});
