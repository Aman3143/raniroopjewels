import { InventoryChangeReason, Prisma, ProductStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { deleteCloudImageByKey } from "@/lib/media/storage";
import {
  adminProductListQuerySchema,
  adminProductPayloadSchema,
} from "@/lib/validation/admin-product";
import { serializeOptionalPaise, serializePaise } from "@/lib/money";

function toPaise(inr: number): bigint {
  return BigInt(Math.round(inr * 100));
}

const adminProductInclude = {
  category: { select: { id: true, name: true, slug: true } },
  collections: { select: { id: true, name: true, slug: true } },
  variants: {
    orderBy: [{ isDefault: "desc" as const }, { createdAt: "asc" as const }],
  },
  images: {
    orderBy: [{ isPrimary: "desc" as const }, { sortOrder: "asc" as const }],
  },
  _count: {
    select: { orderItems: true },
  },
} satisfies Prisma.ProductInclude;

type AdminProductWithRelations = Prisma.ProductGetPayload<{
  include: typeof adminProductInclude;
}>;

export function serializeAdminProduct(p: AdminProductWithRelations) {
  const totalStock = p.variants.reduce((sum, v) => sum + v.stockQty, 0);
  const lowStock = p.variants.some(
    (v) => v.stockQty > 0 && v.stockQty <= v.lowStockThreshold
  );
  const defaultVariant = p.variants.find((v) => v.isDefault) ?? p.variants[0] ?? null;

  return {
    id: p.id,
    title: p.title,
    slug: p.slug,
    shortDescription: p.shortDescription,
    description: p.description,
    categoryId: p.categoryId,
    category: p.category,
    collections: p.collections,
    status: p.status,
    isFeatured: p.isFeatured,
    isAntiTarnish: p.isAntiTarnish,
    careInstructions: p.careInstructions,
    specifications:
      p.specifications &&
      typeof p.specifications === "object" &&
      !Array.isArray(p.specifications)
        ? (p.specifications as Record<string, unknown>)
        : {},
    orderReferenceCount: p._count.orderItems,
    totalStock,
    lowStock,
    defaultPriceINR: defaultVariant
      ? Number(defaultVariant.priceInPaise / 100n)
      : 0,
    variants: p.variants.map((v) => ({
      id: v.id,
      sku: v.sku,
      name: v.name,
      priceInPaise: serializePaise(v.priceInPaise),
      priceINR: Number(v.priceInPaise / 100n),
      compareAtPriceInPaise: serializeOptionalPaise(v.compareAtPriceInPaise),
      compareAtPriceINR:
        v.compareAtPriceInPaise !== null
          ? Number(v.compareAtPriceInPaise / 100n)
          : null,
      stockQty: v.stockQty,
      lowStockThreshold: v.lowStockThreshold,
      isDefault: v.isDefault,
      isActive: v.isActive,
      attributes:
        v.attributes &&
        typeof v.attributes === "object" &&
        !Array.isArray(v.attributes)
          ? (v.attributes as Record<string, unknown>)
          : null,
    })),
    images: p.images.map((img) => ({
      id: img.id,
      url: img.url,
      storageKey: img.storageKey,
      altText: img.altText,
      sortOrder: img.sortOrder,
      isPrimary: img.isPrimary,
      mimeType: img.mimeType,
      fileSizeBytes: img.fileSizeBytes,
    })),
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

export async function listAdminProducts(rawQuery: Record<string, unknown>) {
  const query = adminProductListQuerySchema.parse(rawQuery);
  const where: Prisma.ProductWhereInput = {};

  if (query.q) {
    where.OR = [
      { title: { contains: query.q, mode: "insensitive" } },
      { slug: { contains: query.q, mode: "insensitive" } },
      { variants: { some: { sku: { contains: query.q, mode: "insensitive" } } } },
    ];
  }
  if (query.categoryId && query.categoryId !== "all") {
    where.categoryId = query.categoryId;
  }
  if (query.status !== "all") {
    where.status = query.status as ProductStatus;
  }
  if (query.stock === "out_of_stock") {
    where.variants = { every: { stockQty: 0 } };
  } else if (query.stock === "in_stock") {
    where.variants = { some: { stockQty: { gt: 0 } } };
  } else if (query.stock === "low_stock") {
    where.variants = { some: { stockQty: { gt: 0, lte: 5 } } };
  }

  const [total, rows] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      include: adminProductInclude,
      orderBy: [{ updatedAt: "desc" }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
  ]);

  return {
    products: rows.map(serializeAdminProduct),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function getAdminProductById(productId: string) {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    include: adminProductInclude,
  });

  if (!product) {
    throw new AppError("Product not found.", 404, "PRODUCT_NOT_FOUND");
  }

  const variantIds = product.variants.map((v) => v.id);
  const recentLogs =
    variantIds.length > 0
      ? await prisma.inventoryLog.findMany({
          where: { variantId: { in: variantIds } },
          orderBy: { createdAt: "desc" },
          take: 20,
          include: {
            variant: { select: { sku: true, name: true } },
            createdBy: { select: { name: true, email: true } },
          },
        })
      : [];

  return {
    product: serializeAdminProduct(product),
    inventoryLogs: recentLogs.map((l) => ({
      id: l.id,
      sku: l.variant.sku,
      variantName: l.variant.name,
      changeQty: l.changeQty,
      balanceAfterQty: l.balanceAfterQty,
      reason: l.reason,
      referenceId: l.referenceId,
      actor: l.createdBy?.name ?? "System",
      createdAt: l.createdAt.toISOString(),
    })),
  };
}

export async function createAdminProduct(input: unknown, adminUserId: string) {
  const data = adminProductPayloadSchema.parse(input);

  // Normalize exactly one default variant
  const defaultIdx = Math.max(
    0,
    data.variants.findIndex((v) => v.isDefault)
  );
  // Normalize exactly one primary image (if any images provided)
  const primaryImgIdx =
    data.images.length > 0
      ? Math.max(
          0,
          data.images.findIndex((img) => img.isPrimary)
        )
      : -1;

  try {
    const created = await prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          title: data.title,
          slug: data.slug,
          shortDescription: data.shortDescription ?? null,
          description: data.description ?? null,
          categoryId: data.categoryId,
          status: data.status as ProductStatus,
          isFeatured: data.isFeatured,
          isAntiTarnish: data.isAntiTarnish,
          careInstructions: data.careInstructions ?? null,
          specifications: (data.specifications ?? {}) as Prisma.InputJsonValue,
          collections:
            data.collectionIds.length > 0
              ? { connect: data.collectionIds.map((id) => ({ id })) }
              : undefined,
        },
      });

      for (let i = 0; i < data.variants.length; i++) {
        const v = data.variants[i];
        const createdVariant = await tx.productVariant.create({
          data: {
            productId: product.id,
            sku: v.sku,
            name: v.name,
            priceInPaise: toPaise(v.priceINR),
            compareAtPriceInPaise:
              v.compareAtPriceINR !== null && v.compareAtPriceINR !== undefined
                ? toPaise(v.compareAtPriceINR)
                : null,
            stockQty: v.stockQty,
            lowStockThreshold: v.lowStockThreshold,
            isDefault: i === defaultIdx,
            isActive: v.isActive,
            attributes: (v.attributes ?? { finish: v.name }) as Prisma.InputJsonValue,
          },
        });

        if (v.stockQty > 0) {
          await tx.inventoryLog.create({
            data: {
              variantId: createdVariant.id,
              changeQty: v.stockQty,
              balanceAfterQty: v.stockQty,
              reason: InventoryChangeReason.ADMIN_ADJUSTMENT,
              referenceId: "INITIAL_STOCK",
              createdById: adminUserId,
            },
          });
        }
      }

      for (let i = 0; i < data.images.length; i++) {
        const img = data.images[i];
        await tx.productImage.create({
          data: {
            productId: product.id,
            url: img.url,
            storageKey: img.storageKey ?? null,
            altText: img.altText ?? data.title,
            sortOrder: i,
            isPrimary: i === primaryImgIdx,
            mimeType: img.mimeType ?? null,
            fileSizeBytes: img.fileSizeBytes ?? null,
          },
        });
      }

      return tx.product.findUniqueOrThrow({
        where: { id: product.id },
        include: adminProductInclude,
      });
    });

    return serializeAdminProduct(created);
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      throw new AppError(
        "A product with this slug or a variant with this SKU already exists.",
        409,
        "DUPLICATE_SLUG_OR_SKU"
      );
    }
    throw err;
  }
}

export async function updateAdminProduct(
  productId: string,
  input: unknown,
  adminUserId: string
) {
  const data = adminProductPayloadSchema.parse(input);

  const defaultIdx = Math.max(
    0,
    data.variants.findIndex((v) => v.isDefault)
  );
  const primaryImgIdx =
    data.images.length > 0
      ? Math.max(
          0,
          data.images.findIndex((img) => img.isPrimary)
        )
      : -1;

  const removedStorageKeys: string[] = [];

  try {
    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.product.findUnique({
        where: { id: productId },
        include: {
          variants: { include: { _count: { select: { orderItems: true, inventoryLogs: true } } } },
          images: true,
        },
      });
      if (!existing) {
        throw new AppError("Product not found.", 404, "PRODUCT_NOT_FOUND");
      }

      await tx.product.update({
        where: { id: productId },
        data: {
          title: data.title,
          slug: data.slug,
          shortDescription: data.shortDescription ?? null,
          description: data.description ?? null,
          categoryId: data.categoryId,
          status: data.status as ProductStatus,
          isFeatured: data.isFeatured,
          isAntiTarnish: data.isAntiTarnish,
          careInstructions: data.careInstructions ?? null,
          specifications: (data.specifications ?? {}) as Prisma.InputJsonValue,
          collections: {
            set: data.collectionIds.map((id) => ({ id })),
          },
        },
      });

      // Clear isDefault temporarily so partial unique index never collides during swap
      await tx.productVariant.updateMany({
        where: { productId, isDefault: true },
        data: { isDefault: false },
      });

      const incomingVariantIds = new Set(
        data.variants.map((v) => v.id).filter(Boolean) as string[]
      );

      // Handle removed variants safely: deactivate if referenced by orders/logs, else delete
      for (const oldV of existing.variants) {
        if (!incomingVariantIds.has(oldV.id)) {
          if (oldV._count.orderItems > 0 || oldV._count.inventoryLogs > 0) {
            await tx.productVariant.update({
              where: { id: oldV.id },
              data: { isActive: false, isDefault: false },
            });
          } else {
            await tx.productVariant.delete({ where: { id: oldV.id } });
          }
        }
      }

      for (let i = 0; i < data.variants.length; i++) {
        const v = data.variants[i];
        const existingV = v.id
          ? existing.variants.find((ev) => ev.id === v.id)
          : undefined;

        if (existingV) {
          const stockDelta = v.stockQty - existingV.stockQty;
          await tx.productVariant.update({
            where: { id: existingV.id },
            data: {
              sku: v.sku,
              name: v.name,
              priceInPaise: toPaise(v.priceINR),
              compareAtPriceInPaise:
                v.compareAtPriceINR !== null && v.compareAtPriceINR !== undefined
                  ? toPaise(v.compareAtPriceINR)
                  : null,
              stockQty: v.stockQty,
              lowStockThreshold: v.lowStockThreshold,
              isDefault: i === defaultIdx,
              isActive: v.isActive,
              attributes: (v.attributes ?? { finish: v.name }) as Prisma.InputJsonValue,
            },
          });

          if (stockDelta !== 0) {
            await tx.inventoryLog.create({
              data: {
                variantId: existingV.id,
                changeQty: stockDelta,
                balanceAfterQty: v.stockQty,
                reason: InventoryChangeReason.ADMIN_ADJUSTMENT,
                referenceId: "PRODUCT_EDIT",
                createdById: adminUserId,
              },
            });
          }
        } else {
          const createdV = await tx.productVariant.create({
            data: {
              productId,
              sku: v.sku,
              name: v.name,
              priceInPaise: toPaise(v.priceINR),
              compareAtPriceInPaise:
                v.compareAtPriceINR !== null && v.compareAtPriceINR !== undefined
                  ? toPaise(v.compareAtPriceINR)
                  : null,
              stockQty: v.stockQty,
              lowStockThreshold: v.lowStockThreshold,
              isDefault: i === defaultIdx,
              isActive: v.isActive,
              attributes: (v.attributes ?? { finish: v.name }) as Prisma.InputJsonValue,
            },
          });

          if (v.stockQty > 0) {
            await tx.inventoryLog.create({
              data: {
                variantId: createdV.id,
                changeQty: v.stockQty,
                balanceAfterQty: v.stockQty,
                reason: InventoryChangeReason.ADMIN_ADJUSTMENT,
                referenceId: "NEW_VARIANT_STOCK",
                createdById: adminUserId,
              },
            });
          }
        }
      }

      // Sync ProductImage gallery cleanly (avoiding partial unique index collision on isPrimary)
      const incomingImageIds = new Set(
        data.images.map((img) => img.id).filter(Boolean) as string[]
      );

      for (const oldImg of existing.images) {
        if (!incomingImageIds.has(oldImg.id)) {
          await tx.productImage.delete({ where: { id: oldImg.id } });
          if (oldImg.storageKey) {
            removedStorageKeys.push(oldImg.storageKey);
          }
        }
      }

      await tx.productImage.updateMany({
        where: { productId, isPrimary: true },
        data: { isPrimary: false },
      });

      for (let i = 0; i < data.images.length; i++) {
        const img = data.images[i];
        const existingImg = img.id
          ? existing.images.find((ei) => ei.id === img.id)
          : undefined;

        if (existingImg) {
          await tx.productImage.update({
            where: { id: existingImg.id },
            data: {
              url: img.url,
              altText: img.altText ?? data.title,
              sortOrder: i,
              isPrimary: i === primaryImgIdx,
            },
          });
        } else {
          await tx.productImage.create({
            data: {
              productId,
              url: img.url,
              storageKey: img.storageKey ?? null,
              altText: img.altText ?? data.title,
              sortOrder: i,
              isPrimary: i === primaryImgIdx,
              mimeType: img.mimeType ?? null,
              fileSizeBytes: img.fileSizeBytes ?? null,
            },
          });
        }
      }

      return tx.product.findUniqueOrThrow({
        where: { id: productId },
        include: adminProductInclude,
      });
    });

    // After DB transaction commits, safely remove orphaned cloud storage keys
    for (const key of removedStorageKeys) {
      const stillReferenced = await prisma.productImage.count({
        where: { storageKey: key },
      });
      if (stillReferenced === 0) {
        await deleteCloudImageByKey(key).catch(() => {});
      }
    }

    return serializeAdminProduct(updated);
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      throw new AppError(
        "Duplicate slug, SKU, or image storage key detected.",
        409,
        "DUPLICATE_CONSTRAINT"
      );
    }
    throw err;
  }
}

export async function updateAdminProductStatus(
  productId: string,
  status: ProductStatus
) {
  const existing = await prisma.product.findUnique({ where: { id: productId } });
  if (!existing) {
    throw new AppError("Product not found.", 404, "PRODUCT_NOT_FOUND");
  }
  const updated = await prisma.product.update({
    where: { id: productId },
    data: { status },
    include: adminProductInclude,
  });
  return serializeAdminProduct(updated);
}

/**
 * Archives a product safely. Never permanently deletes products referenced by historical orders.
 */
export async function archiveAdminProduct(productId: string) {
  return updateAdminProductStatus(productId, ProductStatus.ARCHIVED);
}
