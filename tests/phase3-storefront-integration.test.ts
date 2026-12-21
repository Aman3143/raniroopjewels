import { describe, expect, it, afterAll } from "vitest";
import { ProductStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  getPublishedProductBySlug,
  listActiveCategories,
  listActiveCollections,
  listPublishedProducts,
} from "@/lib/catalog/service";
import {
  addCartItem,
  clearCartByIdentity,
  getCartSummary,
  mergeGuestCartIntoUserCart,
  removeCartItemById,
  updateCartItemQuantity,
} from "@/lib/cart/service";
import {
  addToUserWishlist,
  getUserWishlist,
  removeFromUserWishlist,
} from "@/lib/wishlist/service";
import { registerCustomer } from "@/lib/auth/service";
import { AppError } from "@/lib/errors";

const hasDatabase = Boolean(process.env.DATABASE_URL);
const describeDb = hasDatabase ? describe : describe.skip;

describeDb("Phase 3 Live Neon Storefront Integration (Catalog, Search, Cart, Wishlist)", () => {
  const runId = `p3_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
  const userEmailA = `p3.a.${runId}@example.com`;
  const userEmailB = `p3.b.${runId}@example.com`;
  const guestToken = `guest_token_${runId}_abcdef1234567890`;

  const createdUserIds: string[] = [];
  let draftProductId: string | null = null;

  afterAll(async () => {
    await clearCartByIdentity({ guestRawToken: guestToken }).catch(() => {});
    if (draftProductId) {
      await prisma.product.deleteMany({ where: { id: draftProductId } });
    }
    if (createdUserIds.length > 0) {
      await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    }
    await prisma.$disconnect();
  });

  it("lists active categories, collections, paginated products, search, filters, sorting, and hides DRAFT products", async () => {
    const categories = await listActiveCategories();
    expect(categories.length).toBeGreaterThanOrEqual(8);

    const collections = await listActiveCollections();
    expect(collections.length).toBeGreaterThanOrEqual(5);

    // Create a temporary DRAFT product and verify it is NOT exposed to customers
    const draft = await prisma.product.create({
      data: {
        title: `Unpublished Draft Ring ${runId}`,
        slug: `unpublished-draft-${runId}`,
        categoryId: categories[0].id,
        status: ProductStatus.DRAFT,
        variants: {
          create: {
            sku: `DRAFT-SKU-${runId}`,
            name: "Gold",
            priceInPaise: 15000n,
            stockQty: 10,
            isDefault: true,
          },
        },
      },
    });
    draftProductId = draft.id;

    // Listing must hide DRAFT
    const page1 = await listPublishedProducts({
      sort: "featured",
      page: 1,
      limit: 6,
    });
    expect(page1.products.length).toBe(6);
    expect(page1.pagination.total).toBeGreaterThanOrEqual(16);
    expect(page1.pagination.totalPages).toBeGreaterThanOrEqual(3);
    expect(page1.products.some((p) => p.id === draft.id)).toBe(false);

    // Detail lookup on DRAFT must return 404
    await expect(getPublishedProductBySlug(draft.slug)).rejects.toMatchObject({
      statusCode: 404,
      code: "PRODUCT_NOT_FOUND",
    });

    // Search + Category + Collection + Price range + Sorting
    const searchRes = await listPublishedProducts({
      q: "Lavender",
      sort: "featured",
      page: 1,
      limit: 12,
    });
    expect(searchRes.products.length).toBeGreaterThanOrEqual(1);
    expect(searchRes.products[0].title.toLowerCase()).toContain("lavender");

    const ringsRes = await listPublishedProducts({
      category: "Rings",
      sort: "priceAsc",
      page: 1,
      limit: 12,
    });
    expect(ringsRes.products.length).toBeGreaterThanOrEqual(2);
    expect(ringsRes.products.every((p) => p.category.name === "Rings")).toBe(true);
    for (let i = 1; i < ringsRes.products.length; i++) {
      expect(ringsRes.products[i].priceINR).toBeGreaterThanOrEqual(
        ringsRes.products[i - 1].priceINR
      );
    }

    const under249 = await listPublishedProducts({
      maxPrice: 249,
      sort: "priceDesc",
      page: 1,
      limit: 16,
    });
    expect(under249.products.length).toBeGreaterThanOrEqual(1);
    expect(under249.products.every((p) => p.priceINR <= 249)).toBe(true);

    const collectionRes = await listPublishedProducts({
      collection: "anti-tarnish",
      sort: "newest",
      page: 1,
      limit: 16,
    });
    expect(collectionRes.products.length).toBeGreaterThanOrEqual(1);
    expect(collectionRes.products.every((p) => p.isAntiTarnish)).toBe(true);
  });

  it("persists guest cart, computes server totals, validates stock, and merges guest cart into customer cart on login", async () => {
    const listed = await listPublishedProducts({
      sort: "priceAsc",
      page: 1,
      limit: 4,
    });
    const prodA = listed.products[0];
    const variantA = prodA.defaultVariant!;

    // 1. Add item to guest cart
    const { summary: guestSummary } = await addCartItem(
      { guestRawToken: guestToken },
      { variantId: variantA.id, quantity: 2, giftNote: "Happy Birthday!" }
    );
    expect(guestSummary.itemCount).toBe(2);
    expect(guestSummary.giftNote).toBe("Happy Birthday!");
    // Server-side price integrity check
    expect(guestSummary.totals.subtotalINR).toBe(variantA.priceINR * 2);

    // 2. Stock validation blocks quantity exceeding available stockQty
    await expect(
      addCartItem(
        { guestRawToken: guestToken },
        { variantId: variantA.id, quantity: variantA.stockQty + 10 }
      )
    ).rejects.toMatchObject({ statusCode: 409, code: "INSUFFICIENT_STOCK" });

    // 3. Server-side coupon calculation (SPARKLE10 = 10% off)
    const withCoupon = await getCartSummary(
      { guestRawToken: guestToken },
      { coupon: "SPARKLE10", giftWrap: true }
    );
    expect(withCoupon.coupon?.code).toBe("SPARKLE10");
    expect(withCoupon.totals.discountINR).toBeGreaterThan(0);

    // 4. Register Customer A and merge guest cart into Customer A's DB cart
    const custA = await registerCustomer({
      name: "Cart Merge Customer",
      email: userEmailA,
      password: "CustomerPass@123",
    });
    createdUserIds.push(custA.user.id);

    await mergeGuestCartIntoUserCart(custA.user.id, guestToken);

    const mergedCart = await getCartSummary({ userId: custA.user.id });
    expect(mergedCart.itemCount).toBe(2);
    expect(mergedCart.giftNote).toBe("Happy Birthday!");

    // Guest cart is cleaned up after merge
    const emptyGuest = await getCartSummary({ guestRawToken: guestToken });
    expect(emptyGuest.itemCount).toBe(0);

    // 5. Update quantity & remove item on authenticated cart
    const itemId = mergedCart.items[0].itemId;
    const updated = await updateCartItemQuantity(
      { userId: custA.user.id },
      itemId,
      3
    );
    expect(updated.itemCount).toBe(3);

    const afterRemove = await removeCartItemById(
      { userId: custA.user.id },
      itemId
    );
    expect(afterRemove.itemCount).toBe(0);
  });

  it("persists wishlist per customer, prevents duplicates, and isolates users", async () => {
    const listed = await listPublishedProducts({
      sort: "featured",
      page: 1,
      limit: 2,
    });
    const prod = listed.products[0];

    const custB = await registerCustomer({
      name: "Wishlist Customer",
      email: userEmailB,
      password: "CustomerPass@123",
    });
    createdUserIds.push(custB.user.id);

    // Add twice -> duplicate prevented cleanly
    await addToUserWishlist(custB.user.id, prod.id);
    const afterDup = await addToUserWishlist(custB.user.id, prod.id);
    expect(afterDup).toHaveLength(1);
    expect(afterDup[0].product.id).toBe(prod.id);

    // Customer A cannot see Customer B's wishlist
    const custAWishlist = await getUserWishlist(createdUserIds[0]);
    expect(custAWishlist.some((i) => i.product.id === prod.id)).toBe(false);

    // Invalid/unpublished product rejected with 404
    await expect(
      addToUserWishlist(custB.user.id, "nonexistent-product-id")
    ).rejects.toBeInstanceOf(AppError);

    // Remove cleanly
    const afterDel = await removeFromUserWishlist(custB.user.id, prod.id);
    expect(afterDel).toHaveLength(0);
  });
});
