import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { ProductStatus, Role } from "@prisma/client";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/auth/password";
import {
  getActiveCollectionOrCategoryBySlug,
  getPublishedProductBySlug,
  listPublishedProducts,
  listRelatedPublishedProducts,
} from "@/lib/catalog/service";
import { addCartItem, getCartSummary } from "@/lib/cart/service";
import {
  addToUserWishlist,
  getUserWishlist,
  removeFromUserWishlist,
} from "@/lib/wishlist/service";

const TAG = `p71-${Date.now()}`;
let categoryId = "";
let activeProductId = "";
let activeSlug = `p71-active-${TAG}`;
let draftProductId = "";
let draftSlug = `p71-draft-${TAG}`;
let activeCollectionId = "";
let activeCollectionSlug = `p71-col-${TAG}`;
let inactiveCollectionId = "";
let inactiveCollectionSlug = `p71-inactive-col-${TAG}`;
let variantLowStockId = "";
let userId = "";

describe("Phase 7.1 — Live Storefront Routes (/shop, /products/[slug], /collections/[slug])", () => {
  beforeAll(async () => {
    const [cat, pwHash] = await Promise.all([
      prisma.category.findFirstOrThrow({ where: { isActive: true } }),
      hashPassword("StrongPass@2026!"),
    ]);
    categoryId = cat.id;

    const user = await prisma.user.create({
      data: {
        name: "Phase 7.1 Shopper",
        email: `${TAG}@example.com`,
        passwordHash: pwHash,
        role: Role.CUSTOMER,
      },
    });
    userId = user.id;

    const activeProd = await prisma.product.create({
      data: {
        title: `Phase71 Royal Cuff ${TAG}`,
        slug: activeSlug,
        shortDescription: "Live DB cuff for Phase 7.1 verification",
        categoryId,
        status: ProductStatus.ACTIVE,
        isAntiTarnish: true,
        images: {
          create: [
            {
              url: "/images/rr/img_5.jpg",
              altText: "Royal Cuff primary",
              sortOrder: 0,
              isPrimary: true,
            },
            {
              url: "/images/rr/img_6.jpg",
              altText: "Royal Cuff secondary",
              sortOrder: 1,
              isPrimary: false,
            },
          ],
        },
        variants: {
          create: [
            {
              sku: `SKU-${TAG}-A`,
              name: "Champagne Gold",
              priceInPaise: BigInt(79900),
              compareAtPriceInPaise: BigInt(119900),
              stockQty: 2,
              isDefault: true,
              isActive: true,
            },
            {
              sku: `SKU-${TAG}-B`,
              name: "Rose Gold",
              priceInPaise: BigInt(89900),
              stockQty: 5,
              isDefault: false,
              isActive: true,
            },
          ],
        },
      },
      include: { variants: true },
    });
    activeProductId = activeProd.id;
    variantLowStockId = activeProd.variants.find((v) => v.isDefault)!.id;

    const draftProd = await prisma.product.create({
      data: {
        title: `Phase71 Draft Hidden ${TAG}`,
        slug: draftSlug,
        categoryId,
        status: ProductStatus.DRAFT,
        variants: {
          create: {
            sku: `SKU-${TAG}-DRAFT`,
            name: "Default",
            priceInPaise: BigInt(49900),
            stockQty: 10,
            isDefault: true,
            isActive: true,
          },
        },
      },
    });
    draftProductId = draftProd.id;

    const [activeCol, inactiveCol] = await Promise.all([
      prisma.collection.create({
        data: {
          name: `Phase71 Active Edit ${TAG}`,
          slug: activeCollectionSlug,
          isActive: true,
          sortOrder: 1,
          products: { connect: { id: activeProductId } },
        },
      }),
      prisma.collection.create({
        data: {
          name: `Phase71 Inactive Edit ${TAG}`,
          slug: inactiveCollectionSlug,
          isActive: false,
          sortOrder: 2,
        },
      }),
    ]);
    activeCollectionId = activeCol.id;
    inactiveCollectionId = inactiveCol.id;
  });

  afterAll(async () => {
    if (userId) {
      await prisma.wishlistItem.deleteMany({ where: { userId } });
      await prisma.cart.deleteMany({ where: { userId } });
      await prisma.user.deleteMany({ where: { id: userId } });
    }
    const colIds = [activeCollectionId, inactiveCollectionId].filter(Boolean);
    if (colIds.length > 0) {
      await prisma.collection.deleteMany({ where: { id: { in: colIds } } });
    }
    const prodIds = [activeProductId, draftProductId].filter(Boolean);
    if (prodIds.length > 0) {
      await prisma.productImage.deleteMany({
        where: { productId: { in: prodIds } },
      });
      await prisma.productVariant.deleteMany({
        where: { productId: { in: prodIds } },
      });
      await prisma.product.deleteMany({ where: { id: { in: prodIds } } });
    }
  });

  it("1. Fetches active product by DB slug with variants & gallery, and returns 404 for DRAFT or nonexistent slugs", async () => {
    const product = await getPublishedProductBySlug(activeSlug);
    expect(product.slug).toBe(activeSlug);
    expect(product.images).toHaveLength(2);
    expect(product.variants).toHaveLength(2);
    expect(product.priceINR).toBe(799);
    expect(product.compareAtPriceINR).toBe(1199);

    // Related products excludes current product
    const related = await listRelatedPublishedProducts(
      product.id,
      product.category.id,
      4
    );
    expect(related.every((r) => r.id !== product.id)).toBe(true);

    // DRAFT product -> 404
    await expect(getPublishedProductBySlug(draftSlug)).rejects.toThrow(
      /Product not found/i
    );

    // Nonexistent slug -> 404
    await expect(
      getPublishedProductBySlug(`does-not-exist-${TAG}`)
    ).rejects.toThrow(/Product not found/i);
  });

  it("2. Resolves active collection & category slugs, returns null (404) for inactive/missing slugs, and filters live collection products", async () => {
    const col = await getActiveCollectionOrCategoryBySlug(activeCollectionSlug);
    expect(col?.kind).toBe("collection");
    expect(col?.id).toBe(activeCollectionId);

    const inactive = await getActiveCollectionOrCategoryBySlug(
      inactiveCollectionSlug
    );
    expect(inactive).toBeNull();

    const missing = await getActiveCollectionOrCategoryBySlug(
      `nonexistent-col-${TAG}`
    );
    expect(missing).toBeNull();

    const filtered = await listPublishedProducts({
      collection: activeCollectionSlug,
      sort: "priceAsc",
      page: 1,
      limit: 12,
    });
    expect(filtered.products.map((p) => p.id)).toEqual([activeProductId]);
    // Draft product never leaks into /shop results
    expect(filtered.products.some((p) => p.id === draftProductId)).toBe(false);
  });

  it("3. Enforces server-side stock & price validation for selected variant in Cart and persists Wishlist", async () => {
    // Adding within stock (qty=2, stock=2) succeeds with server-calculated INR total (2 * 799 = 1598)
    await addCartItem({ userId }, { variantId: variantLowStockId, quantity: 2 });
    const summary = await getCartSummary({ userId });
    expect(summary.totals.subtotalINR).toBe(1598);

    // Requesting above available stock (qty=5 > stock=2) is rejected server-side
    await expect(
      addCartItem({ userId }, { variantId: variantLowStockId, quantity: 5 })
    ).rejects.toThrow(/available in stock|stock|insufficient|only/i);

    // Wishlist add & remove
    await addToUserWishlist(userId, activeProductId);
    const list1 = await getUserWishlist(userId);
    expect(list1.some((w) => w.product.id === activeProductId)).toBe(true);

    await removeFromUserWishlist(userId, activeProductId);
    const list2 = await getUserWishlist(userId);
    expect(list2.some((w) => w.product.id === activeProductId)).toBe(false);
  });
});
