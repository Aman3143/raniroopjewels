import { ProductStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { serializeProduct } from "@/lib/catalog/service";

export async function getUserWishlist(userId: string) {
  const rows = await prisma.wishlistItem.findMany({
    where: {
      userId,
      product: { status: ProductStatus.ACTIVE, category: { isActive: true } },
    },
    orderBy: { createdAt: "desc" },
    include: {
      product: {
        include: {
          category: { select: { id: true, name: true, slug: true } },
          collections: {
            where: { isActive: true },
            select: { id: true, name: true, slug: true },
          },
          images: {
            orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
            select: {
              id: true,
              url: true,
              altText: true,
              sortOrder: true,
              isPrimary: true,
              variantId: true,
            },
          },
          variants: {
            where: { isActive: true },
            orderBy: [{ isDefault: "desc" }, { priceInPaise: "asc" }],
            select: {
              id: true,
              sku: true,
              name: true,
              attributes: true,
              priceInPaise: true,
              compareAtPriceInPaise: true,
              stockQty: true,
              isDefault: true,
            },
          },
        },
      },
    },
  });

  return rows.map((r) => ({
    wishlistItemId: r.id,
    savedAt: r.createdAt.toISOString(),
    product: serializeProduct(r.product),
  }));
}

export async function addToUserWishlist(userId: string, productId: string) {
  const product = await prisma.product.findFirst({
    where: { id: productId, status: ProductStatus.ACTIVE },
    select: { id: true },
  });

  if (!product) {
    throw new AppError("Product not found or unavailable.", 404, "PRODUCT_NOT_FOUND");
  }

  // Idempotent upsert prevents duplicate entries cleanly via @@unique([userId, productId])
  await prisma.wishlistItem.upsert({
    where: { userId_productId: { userId, productId } },
    update: {},
    create: { userId, productId },
  });

  return getUserWishlist(userId);
}

export async function removeFromUserWishlist(userId: string, productId: string) {
  await prisma.wishlistItem.deleteMany({
    where: { userId, productId },
  });
  return getUserWishlist(userId);
}
