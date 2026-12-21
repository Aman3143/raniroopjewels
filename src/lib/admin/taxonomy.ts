import { CollectionType, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { AppError } from "@/lib/errors";
import {
  categoryPayloadSchema,
  collectionPayloadSchema,
  updateCategorySchema,
  updateCollectionSchema,
} from "@/lib/validation/phase6";

function isSortOrderColumnMissing(err: unknown): boolean {
  return (
    err instanceof Prisma.PrismaClientKnownRequestError &&
    (err.code === "P2022" || err.code === "P2021")
  );
}

// ============================================================================
// CATEGORY CRUD
// ============================================================================

export async function listAdminCategories() {
  return prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: {
      _count: { select: { products: true, children: true } },
    },
  });
}

export async function createAdminCategory(input: unknown) {
  const data = categoryPayloadSchema.parse(input);
  try {
    return await prisma.category.create({
      data: {
        name: data.name,
        slug: data.slug,
        description: data.description ?? null,
        imageUrl: data.imageUrl ?? null,
        imageStorageKey: data.imageStorageKey ?? null,
        imageAlt: data.imageAlt ?? null,
        parentId: data.parentId ?? null,
        sortOrder: data.sortOrder,
        isActive: data.isActive,
      },
      include: { _count: { select: { products: true } } },
    });
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      throw new AppError(
        `A category with slug "${data.slug}" already exists.`,
        409,
        "DUPLICATE_SLUG"
      );
    }
    throw err;
  }
}

export async function updateAdminCategory(id: string, input: unknown) {
  const data = updateCategorySchema.parse(input);
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError("Category not found.", 404, "CATEGORY_NOT_FOUND");
  }

  try {
    return await prisma.category.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.slug !== undefined ? { slug: data.slug } : {}),
        ...(data.description !== undefined
          ? { description: data.description }
          : {}),
        ...(data.imageUrl !== undefined ? { imageUrl: data.imageUrl } : {}),
        ...(data.imageStorageKey !== undefined
          ? { imageStorageKey: data.imageStorageKey }
          : {}),
        ...(data.imageAlt !== undefined ? { imageAlt: data.imageAlt } : {}),
        ...(data.parentId !== undefined ? { parentId: data.parentId } : {}),
        ...(data.sortOrder !== undefined ? { sortOrder: data.sortOrder } : {}),
        ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
      },
      include: { _count: { select: { products: true } } },
    });
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      throw new AppError(
        "Another category already uses this slug.",
        409,
        "DUPLICATE_SLUG"
      );
    }
    throw err;
  }
}

/**
 * Safely deletes a category.
 * Prevents deleting categories that contain products unless an explicit
 * `reassignToCategoryId` target is provided.
 */
export async function deleteAdminCategory(
  id: string,
  options?: { reassignToCategoryId?: string }
) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.category.findUnique({
      where: { id },
      include: { _count: { select: { products: true } } },
    });
    if (!existing) {
      throw new AppError("Category not found.", 404, "CATEGORY_NOT_FOUND");
    }

    if (existing._count.products > 0) {
      const targetId = options?.reassignToCategoryId;
      if (!targetId || targetId === id) {
        throw new AppError(
          `Cannot delete "${existing.name}" because ${existing._count.products} product(s) belong to it. Disable the category or reassign its products first.`,
          409,
          "CATEGORY_HAS_PRODUCTS"
        );
      }

      const target = await tx.category.findUnique({ where: { id: targetId } });
      if (!target) {
        throw new AppError(
          "Reassignment target category not found.",
          404,
          "TARGET_CATEGORY_NOT_FOUND"
        );
      }

      await tx.product.updateMany({
        where: { categoryId: id },
        data: { categoryId: targetId },
      });
    }

    await tx.category.delete({ where: { id } });
    return { deletedId: id };
  });
}

// ============================================================================
// COLLECTION CRUD (with safe fallback before sortOrder migration is applied)
// ============================================================================

export async function listAdminCollections() {
  try {
    return await prisma.collection.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: {
        products: { select: { id: true, title: true, slug: true } },
        _count: { select: { products: true } },
      },
    });
  } catch (err) {
    if (!isSortOrderColumnMissing(err)) throw err;
    const rows = await prisma.collection.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        slug: true,
        type: true,
        description: true,
        bannerUrl: true,
        bannerStorageKey: true,
        bannerAlt: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        products: { select: { id: true, title: true, slug: true } },
        _count: { select: { products: true } },
      },
    });
    return rows.map((r) => ({ ...r, sortOrder: 0 }));
  }
}

export async function createAdminCollection(input: unknown) {
  const data = collectionPayloadSchema.parse(input);
  try {
    return await prisma.collection.create({
      data: {
        name: data.name,
        slug: data.slug,
        type: data.type as CollectionType,
        description: data.description ?? null,
        bannerUrl: data.bannerUrl ?? null,
        bannerStorageKey: data.bannerStorageKey ?? null,
        bannerAlt: data.bannerAlt ?? null,
        sortOrder: data.sortOrder,
        isActive: data.isActive,
        ...(data.productIds && data.productIds.length > 0
          ? {
              products: {
                connect: data.productIds.map((pid) => ({ id: pid })),
              },
            }
          : {}),
      },
      include: {
        products: { select: { id: true, title: true, slug: true } },
        _count: { select: { products: true } },
      },
    });
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      throw new AppError(
        `A collection with slug "${data.slug}" already exists.`,
        409,
        "DUPLICATE_SLUG"
      );
    }
    throw err;
  }
}

export async function updateAdminCollection(id: string, input: unknown) {
  const data = updateCollectionSchema.parse(input);
  const existing = await prisma.collection.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError("Collection not found.", 404, "COLLECTION_NOT_FOUND");
  }

  try {
    return await prisma.collection.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.slug !== undefined ? { slug: data.slug } : {}),
        ...(data.type !== undefined ? { type: data.type as CollectionType } : {}),
        ...(data.description !== undefined
          ? { description: data.description }
          : {}),
        ...(data.bannerUrl !== undefined ? { bannerUrl: data.bannerUrl } : {}),
        ...(data.bannerStorageKey !== undefined
          ? { bannerStorageKey: data.bannerStorageKey }
          : {}),
        ...(data.bannerAlt !== undefined ? { bannerAlt: data.bannerAlt } : {}),
        ...(data.sortOrder !== undefined ? { sortOrder: data.sortOrder } : {}),
        ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
        ...(data.productIds !== undefined
          ? {
              products: {
                set: data.productIds.map((pid) => ({ id: pid })),
              },
            }
          : {}),
      },
      include: {
        products: { select: { id: true, title: true, slug: true } },
        _count: { select: { products: true } },
      },
    });
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      throw new AppError(
        "Another collection already uses this slug.",
        409,
        "DUPLICATE_SLUG"
      );
    }
    throw err;
  }
}

/**
 * Safely deletes a collection by detaching its many-to-many product links
 * without deleting any products.
 */
export async function deleteAdminCollection(id: string) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.collection.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError("Collection not found.", 404, "COLLECTION_NOT_FOUND");
    }

    await tx.collection.update({
      where: { id },
      data: { products: { set: [] } },
    });
    await tx.collection.delete({ where: { id } });
    return { deletedId: id };
  });
}
