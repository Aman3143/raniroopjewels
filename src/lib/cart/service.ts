import crypto from "crypto";
import { cookies } from "next/headers";
import { ProductStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { hashToken } from "@/lib/auth/session";
import { formatPaiseToINR, serializePaise } from "@/lib/money";

export const GUEST_CART_COOKIE_NAME = "rr_guest_cart";
const GUEST_CART_TTL_MS = 30 * 24 * 60 * 60 * 1000;

// Server-side commercial constants in paise (INR * 100)
const FREE_SHIPPING_THRESHOLD_PAISE = 59900n; // ₹599
const STANDARD_SHIPPING_PAISE = 4900n; // ₹49
const GIFT_WRAP_PAISE = 4900n; // ₹49

export interface CartIdentity {
  userId?: string;
  guestRawToken?: string | null;
}

export function generateGuestCartToken(): string {
  return crypto.randomBytes(24).toString("base64url");
}

export async function getGuestCartTokenFromCookies(): Promise<string | null> {
  const store = await cookies();
  return store.get(GUEST_CART_COOKIE_NAME)?.value ?? null;
}

export async function setGuestCartCookie(rawToken: string): Promise<void> {
  const store = await cookies();
  store.set(GUEST_CART_COOKIE_NAME, rawToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(Date.now() + GUEST_CART_TTL_MS),
  });
}

export async function clearGuestCartCookie(): Promise<void> {
  const store = await cookies();
  store.set(GUEST_CART_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(0),
  });
}

const cartInclude = {
  items: {
    orderBy: { createdAt: "asc" as const },
    include: {
      variant: {
        include: {
          product: {
            include: {
              images: {
                orderBy: [{ isPrimary: "desc" as const }, { sortOrder: "asc" as const }],
                take: 1,
              },
              category: { select: { name: true, slug: true } },
            },
          },
        },
      },
    },
  },
};

async function findCartByIdentity(identity: CartIdentity) {
  if (identity.userId) {
    return prisma.cart.findUnique({
      where: { userId: identity.userId },
      include: cartInclude,
    });
  }
  if (identity.guestRawToken) {
    const tokenHash = hashToken(identity.guestRawToken);
    return prisma.cart.findUnique({
      where: { sessionToken: tokenHash },
      include: cartInclude,
    });
  }
  return null;
}

async function getOrCreateCart(identity: CartIdentity) {
  if (identity.userId) {
    const cart = await prisma.cart.upsert({
      where: { userId: identity.userId },
      update: {},
      create: { userId: identity.userId },
    });
    return { cart, newGuestToken: null as string | null };
  }

  const existingToken = identity.guestRawToken;
  if (existingToken) {
    const tokenHash = hashToken(existingToken);
    const cart = await prisma.cart.upsert({
      where: { sessionToken: tokenHash },
      update: {},
      create: { sessionToken: tokenHash },
    });
    return { cart, newGuestToken: null as string | null };
  }

  const newGuestToken = generateGuestCartToken();
  const tokenHash = hashToken(newGuestToken);
  const cart = await prisma.cart.create({
    data: { sessionToken: tokenHash },
  });
  return { cart, newGuestToken };
}

function evaluateCoupon(code: string | undefined, subtotalInPaise: bigint) {
  if (!code || subtotalInPaise <= 0n) {
    return { appliedCoupon: null, discountInPaise: 0n };
  }
  const normalized = code.trim().toUpperCase();
  if (normalized === "SPARKLE10") {
    const discountInPaise = (subtotalInPaise * 10n) / 100n;
    return {
      appliedCoupon: { code: "SPARKLE10", type: "pct" as const, value: 10 },
      discountInPaise,
    };
  }
  if (normalized === "GIFT50") {
    const flat = 5000n;
    const discountInPaise = flat > subtotalInPaise ? subtotalInPaise : flat;
    return {
      appliedCoupon: { code: "GIFT50", type: "flat" as const, value: 50 },
      discountInPaise,
    };
  }
  return { appliedCoupon: null, discountInPaise: 0n };
}

export async function getCartSummary(
  identity: CartIdentity,
  options?: { coupon?: string; giftWrap?: boolean }
) {
  const cart = await findCartByIdentity(identity);

  if (!cart) {
    return {
      cartId: null,
      giftNote: null,
      items: [],
      itemCount: 0,
      coupon: null,
      totals: {
        subtotalInPaise: "0",
        subtotalINR: 0,
        giftWrapInPaise: "0",
        discountInPaise: "0",
        discountINR: 0,
        shippingInPaise: "0",
        shippingINR: 0,
        totalInPaise: "0",
        totalINR: 0,
        totalFormatted: "₹0",
        freeShippingThresholdInPaise: serializePaise(FREE_SHIPPING_THRESHOLD_PAISE),
        remainingForFreeShippingINR: Number(FREE_SHIPPING_THRESHOLD_PAISE / 100n),
      },
      stockIssues: [],
    };
  }

  let subtotalInPaise = 0n;
  let itemCount = 0;
  const stockIssues: Array<{
    itemId: string;
    variantId: string;
    sku: string;
    productTitle: string;
    requestedQty: number;
    availableStock: number;
    reason: "UNAVAILABLE" | "INSUFFICIENT_STOCK";
  }> = [];

  const items = cart.items.map((item) => {
    const v = item.variant;
    const p = v.product;
    const isAvailable =
      v.isActive && p.status === ProductStatus.ACTIVE && v.stockQty > 0;
    const unitPriceInPaise = v.priceInPaise;
    const lineTotalInPaise = unitPriceInPaise * BigInt(item.quantity);

    subtotalInPaise += lineTotalInPaise;
    itemCount += item.quantity;

    if (!v.isActive || p.status !== ProductStatus.ACTIVE) {
      stockIssues.push({
        itemId: item.id,
        variantId: v.id,
        sku: v.sku,
        productTitle: p.title,
        requestedQty: item.quantity,
        availableStock: 0,
        reason: "UNAVAILABLE",
      });
    } else if (v.stockQty < item.quantity) {
      stockIssues.push({
        itemId: item.id,
        variantId: v.id,
        sku: v.sku,
        productTitle: p.title,
        requestedQty: item.quantity,
        availableStock: v.stockQty,
        reason: "INSUFFICIENT_STOCK",
      });
    }

    return {
      itemId: item.id,
      productId: p.id,
      productSlug: p.slug,
      variantId: v.id,
      sku: v.sku,
      name: p.title,
      finish: v.name,
      category: p.category.name,
      img: p.images[0]?.url ?? "/images/rr/img_0.jpg",
      quantity: item.quantity,
      unitPriceInPaise: serializePaise(unitPriceInPaise),
      unitPriceINR: Number(unitPriceInPaise / 100n),
      lineTotalInPaise: serializePaise(lineTotalInPaise),
      lineTotalINR: Number(lineTotalInPaise / 100n),
      availableStock: v.isActive && p.status === ProductStatus.ACTIVE ? v.stockQty : 0,
      isAvailable,
    };
  });

  const giftWrapInPaise =
    options?.giftWrap && itemCount > 0 ? GIFT_WRAP_PAISE : 0n;
  const grossInPaise = subtotalInPaise + giftWrapInPaise;
  const { appliedCoupon, discountInPaise } = evaluateCoupon(
    options?.coupon,
    grossInPaise
  );
  const afterDiscountInPaise =
    grossInPaise > discountInPaise ? grossInPaise - discountInPaise : 0n;
  const shippingInPaise =
    afterDiscountInPaise === 0n ||
    afterDiscountInPaise >= FREE_SHIPPING_THRESHOLD_PAISE
      ? 0n
      : STANDARD_SHIPPING_PAISE;
  const totalInPaise = afterDiscountInPaise + shippingInPaise;
  const remainingPaise =
    afterDiscountInPaise >= FREE_SHIPPING_THRESHOLD_PAISE
      ? 0n
      : FREE_SHIPPING_THRESHOLD_PAISE - afterDiscountInPaise;

  return {
    cartId: cart.id,
    giftNote: cart.giftNote,
    items,
    itemCount,
    coupon: appliedCoupon,
    totals: {
      subtotalInPaise: serializePaise(subtotalInPaise),
      subtotalINR: Number(subtotalInPaise / 100n),
      giftWrapInPaise: serializePaise(giftWrapInPaise),
      discountInPaise: serializePaise(discountInPaise),
      discountINR: Number(discountInPaise / 100n),
      shippingInPaise: serializePaise(shippingInPaise),
      shippingINR: Number(shippingInPaise / 100n),
      totalInPaise: serializePaise(totalInPaise),
      totalINR: Number(totalInPaise / 100n),
      totalFormatted: formatPaiseToINR(totalInPaise),
      freeShippingThresholdInPaise: serializePaise(FREE_SHIPPING_THRESHOLD_PAISE),
      remainingForFreeShippingINR: Number(remainingPaise / 100n),
    },
    stockIssues,
  };
}

export async function addCartItem(
  identity: CartIdentity,
  params: { variantId: string; quantity: number; giftNote?: string }
) {
  const variant = await prisma.productVariant.findUnique({
    where: { id: params.variantId },
    include: { product: { select: { status: true, title: true } } },
  });

  if (!variant || !variant.isActive || variant.product.status !== ProductStatus.ACTIVE) {
    throw new AppError(
      "This product variant is currently unavailable.",
      404,
      "VARIANT_UNAVAILABLE"
    );
  }

  const { cart, newGuestToken } = await getOrCreateCart(identity);

  const existing = await prisma.cartItem.findUnique({
    where: { cartId_variantId: { cartId: cart.id, variantId: variant.id } },
  });

  const nextQty = (existing?.quantity ?? 0) + params.quantity;
  if (nextQty > variant.stockQty) {
    throw new AppError(
      `Only ${variant.stockQty} unit(s) available for ${variant.product.title} (${variant.name}).`,
      409,
      "INSUFFICIENT_STOCK",
      { availableStock: variant.stockQty }
    );
  }

  await prisma.$transaction(async (tx) => {
    await tx.cartItem.upsert({
      where: { cartId_variantId: { cartId: cart.id, variantId: variant.id } },
      update: { quantity: nextQty },
      create: { cartId: cart.id, variantId: variant.id, quantity: nextQty },
    });

    if (params.giftNote !== undefined) {
      await tx.cart.update({
        where: { id: cart.id },
        data: { giftNote: params.giftNote || null },
      });
    }
  });

  const effectiveIdentity: CartIdentity = identity.userId
    ? { userId: identity.userId }
    : { guestRawToken: newGuestToken ?? identity.guestRawToken };

  const summary = await getCartSummary(effectiveIdentity);
  return { summary, newGuestToken };
}

export async function updateCartItemQuantity(
  identity: CartIdentity,
  itemId: string,
  quantity: number
) {
  const cart = await findCartByIdentity(identity);
  if (!cart) {
    throw new AppError("Cart not found.", 404, "CART_NOT_FOUND");
  }

  const item = cart.items.find((i) => i.id === itemId);
  if (!item) {
    throw new AppError("Cart item not found.", 404, "CART_ITEM_NOT_FOUND");
  }

  if (quantity <= 0) {
    await prisma.cartItem.delete({ where: { id: item.id } });
  } else {
    if (
      !item.variant.isActive ||
      item.variant.product.status !== ProductStatus.ACTIVE
    ) {
      throw new AppError("Product is no longer available.", 409, "VARIANT_UNAVAILABLE");
    }
    if (quantity > item.variant.stockQty) {
      throw new AppError(
        `Only ${item.variant.stockQty} unit(s) available in stock.`,
        409,
        "INSUFFICIENT_STOCK",
        { availableStock: item.variant.stockQty }
      );
    }
    await prisma.cartItem.update({
      where: { id: item.id },
      data: { quantity },
    });
  }

  return getCartSummary(identity);
}

export async function removeCartItemById(identity: CartIdentity, itemId: string) {
  const cart = await findCartByIdentity(identity);
  if (!cart) {
    throw new AppError("Cart not found.", 404, "CART_NOT_FOUND");
  }
  const item = cart.items.find((i) => i.id === itemId);
  if (!item) {
    throw new AppError("Cart item not found.", 404, "CART_ITEM_NOT_FOUND");
  }
  await prisma.cartItem.delete({ where: { id: item.id } });
  return getCartSummary(identity);
}

export async function updateCartNote(
  identity: CartIdentity,
  giftNote: string | null
) {
  const cart = await findCartByIdentity(identity);
  if (!cart) {
    throw new AppError("Cart not found.", 404, "CART_NOT_FOUND");
  }
  await prisma.cart.update({
    where: { id: cart.id },
    data: { giftNote },
  });
  return getCartSummary(identity);
}

export async function clearCartByIdentity(identity: CartIdentity) {
  const cart = await findCartByIdentity(identity);
  if (cart) {
    await prisma.$transaction([
      prisma.cartItem.deleteMany({ where: { cartId: cart.id } }),
      prisma.cart.update({ where: { id: cart.id }, data: { giftNote: null } }),
    ]);
  }
  return getCartSummary(identity);
}

/**
 * Safely merges a guest session cart into an authenticated customer's DB cart
 * inside a single transaction on login or registration.
 * Quantities are capped at available active variant stock.
 */
export async function mergeGuestCartIntoUserCart(
  userId: string,
  guestRawToken: string | null | undefined
) {
  if (!guestRawToken) return;
  const guestTokenHash = hashToken(guestRawToken);

  await prisma.$transaction(async (tx) => {
    const guestCart = await tx.cart.findUnique({
      where: { sessionToken: guestTokenHash },
      include: {
        items: {
          include: {
            variant: { include: { product: { select: { status: true } } } },
          },
        },
      },
    });

    if (!guestCart) return;

    const userCart = await tx.cart.upsert({
      where: { userId },
      update: {},
      create: { userId, giftNote: guestCart.giftNote },
    });

    for (const gItem of guestCart.items) {
      const v = gItem.variant;
      if (!v.isActive || v.product.status !== ProductStatus.ACTIVE || v.stockQty <= 0) {
        continue;
      }
      const existing = await tx.cartItem.findUnique({
        where: {
          cartId_variantId: { cartId: userCart.id, variantId: gItem.variantId },
        },
      });
      const combined = (existing?.quantity ?? 0) + gItem.quantity;
      const safeQty = Math.min(combined, v.stockQty);
      if (safeQty > 0) {
        await tx.cartItem.upsert({
          where: {
            cartId_variantId: { cartId: userCart.id, variantId: gItem.variantId },
          },
          update: { quantity: safeQty },
          create: {
            cartId: userCart.id,
            variantId: gItem.variantId,
            quantity: safeQty,
          },
        });
      }
    }

    if (!userCart.giftNote && guestCart.giftNote) {
      await tx.cart.update({
        where: { id: userCart.id },
        data: { giftNote: guestCart.giftNote },
      });
    }

    await tx.cart.delete({ where: { id: guestCart.id } });
  });
}
