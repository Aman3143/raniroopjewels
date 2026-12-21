import { Prisma, ProductStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { formatPaiseToINR, serializeOptionalPaise, serializePaise } from "@/lib/money";
import type { ProductListQuery } from "@/lib/validation/catalog";

export interface SerializedVariant {
  id: string;
  sku: string;
  name: string;
  attributes: Record<string, unknown> | null;
  priceInPaise: string;
  priceINR: number;
  priceFormatted: string;
  compareAtPriceInPaise: string | null;
  compareAtPriceINR: number | null;
  stockQty: number;
  inStock: boolean;
  isDefault: boolean;
}

export interface SerializedProductImage {
  id: string;
  url: string;
  altText: string | null;
  sortOrder: number;
  isPrimary: boolean;
  variantId: string | null;
}

export interface SerializedProduct {
  id: string;
  slug: string;
  title: string;
  shortDescription: string | null;
  description: string | null;
  isFeatured: boolean;
  isAntiTarnish: boolean;
  specifications: Record<string, unknown> | null;
  careInstructions: string | null;
  category: {
    id: string;
    name: string;
    slug: string;
  };
  collections: Array<{
    id: string;
    name: string;
    slug: string;
  }>;
  primaryImage: SerializedProductImage | null;
  images: SerializedProductImage[];
  variants: SerializedVariant[];
  defaultVariant: SerializedVariant | null;
  priceInPaise: string;
  priceINR: number;
  compareAtPriceInPaise: string | null;
  compareAtPriceINR: number | null;
  createdAt: string;
}

const productInclude = {
  category: {
    select: { id: true, name: true, slug: true },
  },
  collections: {
    where: { isActive: true },
    select: { id: true, name: true, slug: true },
  },
  images: {
    orderBy: [{ isPrimary: "desc" as const }, { sortOrder: "asc" as const }],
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
    orderBy: [{ isDefault: "desc" as const }, { priceInPaise: "asc" as const }],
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
} satisfies Prisma.ProductInclude;

type ProductWithRelations = Prisma.ProductGetPayload<{
  include: typeof productInclude;
}>;

export function serializeProduct(p: ProductWithRelations): SerializedProduct {
  const variants: SerializedVariant[] = p.variants.map((v) => ({
    id: v.id,
    sku: v.sku,
    name: v.name,
    attributes:
      v.attributes && typeof v.attributes === "object" && !Array.isArray(v.attributes)
        ? (v.attributes as Record<string, unknown>)
        : null,
    priceInPaise: serializePaise(v.priceInPaise),
    priceINR: Number(v.priceInPaise / 100n),
    priceFormatted: formatPaiseToINR(v.priceInPaise),
    compareAtPriceInPaise: serializeOptionalPaise(v.compareAtPriceInPaise),
    compareAtPriceINR:
      v.compareAtPriceInPaise !== null
        ? Number(v.compareAtPriceInPaise / 100n)
        : null,
    stockQty: v.stockQty,
    inStock: v.stockQty > 0,
    isDefault: v.isDefault,
  }));

  const defaultVariant = variants.find((v) => v.isDefault) ?? variants[0] ?? null;
  const primaryImage = p.images.find((i) => i.isPrimary) ?? p.images[0] ?? null;

  return {
    id: p.id,
    slug: p.slug,
    title: p.title,
    shortDescription: p.shortDescription,
    description: p.description,
    isFeatured: p.isFeatured,
    isAntiTarnish: p.isAntiTarnish,
    specifications:
      p.specifications &&
      typeof p.specifications === "object" &&
      !Array.isArray(p.specifications)
        ? (p.specifications as Record<string, unknown>)
        : null,
    careInstructions: p.careInstructions,
    category: p.category,
    collections: p.collections,
    primaryImage,
    images: p.images,
    variants,
    defaultVariant,
    priceInPaise: defaultVariant?.priceInPaise ?? "0",
    priceINR: defaultVariant?.priceINR ?? 0,
    compareAtPriceInPaise: defaultVariant?.compareAtPriceInPaise ?? null,
    compareAtPriceINR: defaultVariant?.compareAtPriceINR ?? null,
    createdAt: p.createdAt.toISOString(),
  };
}

export async function listPublishedProducts(query: ProductListQuery) {
  const where: Prisma.ProductWhereInput = {
    status: ProductStatus.ACTIVE,
    category: { isActive: true },
    variants: { some: { isActive: true } },
  };

  if (query.q && query.q.length > 0) {
    where.OR = [
      { title: { contains: query.q, mode: "insensitive" } },
      { shortDescription: { contains: query.q, mode: "insensitive" } },
      { description: { contains: query.q, mode: "insensitive" } },
      { category: { name: { contains: query.q, mode: "insensitive" } } },
    ];
  }

  if (query.category && query.category !== "all") {
    where.category = {
      isActive: true,
      OR: [
        { slug: { equals: query.category, mode: "insensitive" } },
        { name: { equals: query.category, mode: "insensitive" } },
      ],
    };
  }

  if (query.collection && query.collection !== "all") {
    where.collections = {
      some: {
        isActive: true,
        slug: { equals: query.collection, mode: "insensitive" },
      },
    };
  }

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    const priceFilter: Prisma.BigIntFilter = {};
    if (query.minPrice !== undefined) {
      priceFilter.gte = BigInt(query.minPrice) * 100n;
    }
    if (query.maxPrice !== undefined) {
      priceFilter.lte = BigInt(query.maxPrice) * 100n;
    }
    where.variants = {
      some: {
        isActive: true,
        priceInPaise: priceFilter,
      },
    };
  }

  // For price sorting across default variants, fetch matching active products
  // in one query (no N+1) and apply deterministic sort + pagination.
  const isPriceSort = query.sort === "priceAsc" || query.sort === "priceDesc";

  if (isPriceSort) {
    const allMatching = await prisma.product.findMany({
      where,
      include: productInclude,
    });
    const serialized = allMatching.map(serializeProduct);
    serialized.sort((a, b) => {
      const pa = BigInt(a.priceInPaise);
      const pb = BigInt(b.priceInPaise);
      if (pa === pb) return a.title.localeCompare(b.title);
      return query.sort === "priceAsc" ? (pa < pb ? -1 : 1) : pa > pb ? -1 : 1;
    });
    const total = serialized.length;
    const totalPages = Math.max(1, Math.ceil(total / query.limit));
    const start = (query.page - 1) * query.limit;
    return {
      products: serialized.slice(start, start + query.limit),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages,
      },
    };
  }

  const orderBy: Prisma.ProductOrderByWithRelationInput[] =
    query.sort === "newest"
      ? [{ createdAt: "desc" }, { id: "asc" }]
      : [{ isFeatured: "desc" }, { createdAt: "asc" }, { id: "asc" }];

  const [total, rows] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      include: productInclude,
      orderBy,
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
  ]);

  return {
    products: rows.map(serializeProduct),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function getPublishedProductBySlug(slugOrId: string) {
  const row = await prisma.product.findFirst({
    where: {
      status: ProductStatus.ACTIVE,
      category: { isActive: true },
      OR: [{ slug: slugOrId }, { id: slugOrId }],
    },
    include: productInclude,
  });

  if (!row) {
    throw new AppError("Product not found.", 404, "PRODUCT_NOT_FOUND");
  }

  return serializeProduct(row);
}

export async function listActiveCategories() {
  const categories = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      imageUrl: true,
      imageAlt: true,
      sortOrder: true,
      _count: {
        select: {
          products: { where: { status: ProductStatus.ACTIVE } },
        },
      },
    },
  });

  return categories.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description,
    imageUrl: c.imageUrl,
    imageAlt: c.imageAlt,
    sortOrder: c.sortOrder,
    productCount: c._count.products,
  }));
}

export async function listActiveCollections() {
  const collections = await prisma.collection.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      slug: true,
      type: true,
      description: true,
      bannerUrl: true,
      bannerAlt: true,
      sortOrder: true,
      _count: {
        select: {
          products: { where: { status: ProductStatus.ACTIVE } },
        },
      },
    },
  });

  return collections.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    type: c.type,
    description: c.description,
    bannerUrl: c.bannerUrl,
    bannerAlt: c.bannerAlt,
    sortOrder: c.sortOrder,
    productCount: c._count.products,
  }));
}

export interface ActiveCollectionOrCategory {
  kind: "collection" | "category";
  id: string;
  name: string;
  slug: string;
  description: string | null;
  bannerUrl: string | null;
  bannerAlt: string | null;
}

/**
 * Resolves an active Collection by slug first, then falls back to an active
 * Category by slug (supporting category URLs under /collections/[slug]).
 * Returns null if missing or inactive so the route emits a proper HTTP 404.
 */
export async function getActiveCollectionOrCategoryBySlug(
  slug: string
): Promise<ActiveCollectionOrCategory | null> {
  const cleanSlug = slug.trim().toLowerCase();
  if (!cleanSlug) return null;

  const collection = await prisma.collection.findFirst({
    where: { slug: { equals: cleanSlug, mode: "insensitive" }, isActive: true },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      bannerUrl: true,
      bannerAlt: true,
    },
  });

  if (collection) {
    return { kind: "collection", ...collection };
  }

  const category = await prisma.category.findFirst({
    where: { slug: { equals: cleanSlug, mode: "insensitive" }, isActive: true },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      imageUrl: true,
      imageAlt: true,
    },
  });

  if (category) {
    return {
      kind: "category",
      id: category.id,
      name: category.name,
      slug: category.slug,
      description: category.description,
      bannerUrl: category.imageUrl,
      bannerAlt: category.imageAlt,
    };
  }

  return null;
}

export async function listRelatedPublishedProducts(
  excludeProductId: string,
  categoryId: string,
  limit = 4
): Promise<SerializedProduct[]> {
  const rows = await prisma.product.findMany({
    where: {
      id: { not: excludeProductId },
      status: ProductStatus.ACTIVE,
      category: { isActive: true },
      variants: { some: { isActive: true } },
    },
    include: productInclude,
    orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
    take: limit * 2,
  });

  // Prefer same-category products first, then fill with featured active products
  const sameCategory = rows.filter((r) => r.category.id === categoryId);
  const others = rows.filter((r) => r.category.id !== categoryId);
  return [...sameCategory, ...others].slice(0, limit).map(serializeProduct);
}
