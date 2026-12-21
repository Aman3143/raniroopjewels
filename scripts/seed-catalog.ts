/**
 * Idempotent, non-destructive catalog seed for Rani Roop Ornaments (Neon Dev).
 * Populates Categories, Collections, Products, ProductVariants, and ProductImages
 * from src/data/catalog.ts without ever deleting or resetting existing data.
 */

import { PrismaClient, CollectionType, ProductStatus } from "@prisma/client";
import { CATEGORY_CARDS, PRODUCTS } from "../src/data/catalog";

const prisma = new PrismaClient();

function toSlug(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const CATEGORIES_SEED = [
  { name: "Rings", slug: "rings", sortOrder: 1, imageUrl: "/images/rr/img_11.jpg", description: "Charming Rings" },
  { name: "Pendants", slug: "pendants", sortOrder: 2, imageUrl: "/images/rr/img_7.jpg", description: "Pretty Pendants" },
  { name: "Chains", slug: "chains", sortOrder: 3, imageUrl: "/images/rr/img_10.jpg", description: "Chains of Charm" },
  { name: "Necklaces", slug: "necklaces", sortOrder: 4, imageUrl: "/images/rr/img_0.jpg", description: "Dreamy Necklaces" },
  { name: "Earrings", slug: "earrings", sortOrder: 5, imageUrl: "/images/rr/img_6.jpg", description: "Versatile Earrings" },
  { name: "Bracelets", slug: "bracelets", sortOrder: 6, imageUrl: "/images/rr/img_5.jpg", description: "Stylish Bracelets" },
  { name: "Gift Boxes", slug: "gift-boxes", sortOrder: 7, imageUrl: "/images/rr/img_2.jpg", description: "Curated Gift Boxes & Hampers" },
  { name: "Sets", slug: "sets", sortOrder: 8, imageUrl: "/images/rr/img_9.jpg", description: "Coordinated Jewellery Sets" },
];

const COLLECTIONS_SEED = [
  {
    name: "Pocket Friendly",
    slug: "pocket-friendly",
    type: CollectionType.MERCHANDISING,
    description: "Everyday rings & dainty pendants under ₹249",
    bannerUrl: "/images/rr/img_7.jpg",
  },
  {
    name: "Anti-Tarnish Edit",
    slug: "anti-tarnish",
    type: CollectionType.MERCHANDISING,
    description: "Skin-safe everyday fashion jewellery curated for lasting shine",
    bannerUrl: "/images/spotlight-antitarnish.jpg",
  },
  {
    name: "Giftables & Boxes",
    slug: "giftables-boxes",
    type: CollectionType.OCCASION,
    description: "Curated birthday and special occasion gift boxes",
    bannerUrl: "/images/rr/img_2.jpg",
  },
  {
    name: "Matching Sets",
    slug: "matching-sets",
    type: CollectionType.OCCASION,
    description: "Coordinated statement ensembles for celebrations",
    bannerUrl: "/images/rr/img_9.jpg",
  },
  {
    name: "Wedding Hampers",
    slug: "wedding-hampers",
    type: CollectionType.OCCASION,
    description: "Customised wedding return gift hampers",
    bannerUrl: "/images/rr/img_13.jpg",
  },
];

async function main() {
  console.log("Seeding Rani Roop Ornaments catalog (non-destructive upsert)...");

  // 1. Categories
  const categoryIdByName = new Map<string, string>();
  for (const cat of CATEGORIES_SEED) {
    const polaroid = CATEGORY_CARDS.find((c) => c.id === cat.name);
    const saved = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        description: polaroid?.label ?? cat.description,
        imageUrl: cat.imageUrl,
        imageAlt: cat.name,
        sortOrder: cat.sortOrder,
        isActive: true,
      },
      create: {
        name: cat.name,
        slug: cat.slug,
        description: polaroid?.label ?? cat.description,
        imageUrl: cat.imageUrl,
        imageAlt: cat.name,
        sortOrder: cat.sortOrder,
        isActive: true,
      },
    });
    categoryIdByName.set(cat.name, saved.id);
  }

  // 2. Collections
  const collectionIdBySlug = new Map<string, string>();
  for (const col of COLLECTIONS_SEED) {
    const saved = await prisma.collection.upsert({
      where: { slug: col.slug },
      update: {
        name: col.name,
        type: col.type,
        description: col.description,
        bannerUrl: col.bannerUrl,
        bannerAlt: col.name,
        isActive: true,
      },
      create: {
        name: col.name,
        slug: col.slug,
        type: col.type,
        description: col.description,
        bannerUrl: col.bannerUrl,
        bannerAlt: col.name,
        isActive: true,
      },
    });
    collectionIdBySlug.set(col.slug, saved.id);
  }

  // 3. Products, Variants & Primary Images
  for (const p of PRODUCTS) {
    const categoryId = categoryIdByName.get(p.category);
    if (!categoryId) {
      throw new Error(`Missing category mapping for ${p.category}`);
    }

    const slug = `${p.id}-${toSlug(p.name)}`;
    const connectCollections: { id: string }[] = [];
    if (p.price <= 249) {
      connectCollections.push({ id: collectionIdBySlug.get("pocket-friendly")! });
    }
    if (p.isAntiTarnish) {
      connectCollections.push({ id: collectionIdBySlug.get("anti-tarnish")! });
    }
    if (p.category === "Gift Boxes") {
      connectCollections.push({ id: collectionIdBySlug.get("giftables-boxes")! });
    }
    if (p.category === "Sets") {
      connectCollections.push({ id: collectionIdBySlug.get("matching-sets")! });
    }
    if (p.id === "rr-10" || p.id === "rr-16") {
      connectCollections.push({ id: collectionIdBySlug.get("wedding-hampers")! });
    }

    const product = await prisma.product.upsert({
      where: { slug },
      update: {
        title: p.name,
        shortDescription: p.desc,
        description: p.desc,
        categoryId,
        status: ProductStatus.ACTIVE,
        isFeatured: true,
        isAntiTarnish: Boolean(p.isAntiTarnish),
        specifications: {
          badge: p.badge,
          shipsText: p.shipsText,
          rating: p.rating,
          reviews: p.reviews,
          finishes: p.finishes,
        },
        collections: {
          set: connectCollections,
        },
      },
      create: {
        title: p.name,
        slug,
        shortDescription: p.desc,
        description: p.desc,
        categoryId,
        status: ProductStatus.ACTIVE,
        isFeatured: true,
        isAntiTarnish: Boolean(p.isAntiTarnish),
        specifications: {
          badge: p.badge,
          shipsText: p.shipsText,
          rating: p.rating,
          reviews: p.reviews,
          finishes: p.finishes,
        },
        collections: {
          connect: connectCollections,
        },
      },
    });

    // Upsert variants (one per finish)
    for (let idx = 0; idx < p.finishes.length; idx++) {
      const finish = p.finishes[idx];
      const sku = `${p.id.toUpperCase()}-${toSlug(finish).toUpperCase()}`;
      const isDefault = idx === 0;

      await prisma.productVariant.upsert({
        where: { sku },
        update: {
          name: finish,
          attributes: { finish },
          priceInPaise: BigInt(p.price * 100),
          compareAtPriceInPaise: BigInt(p.mrp * 100),
          isActive: true,
        },
        create: {
          productId: product.id,
          sku,
          name: finish,
          attributes: { finish },
          priceInPaise: BigInt(p.price * 100),
          compareAtPriceInPaise: BigInt(p.mrp * 100),
          stockQty: 25,
          lowStockThreshold: 5,
          isDefault,
          isActive: true,
        },
      });
    }

    // Ensure primary image exists without duplicating
    const existingPrimary = await prisma.productImage.findFirst({
      where: { productId: product.id, isPrimary: true },
    });
    if (!existingPrimary) {
      await prisma.productImage.create({
        data: {
          productId: product.id,
          url: p.img,
          altText: p.name,
          sortOrder: 0,
          isPrimary: true,
        },
      });
    }
  }

  const [catCount, colCount, prodCount, varCount, imgCount] = await Promise.all([
    prisma.category.count(),
    prisma.collection.count(),
    prisma.product.count(),
    prisma.productVariant.count(),
    prisma.productImage.count(),
  ]);

  console.log("Seed complete:", {
    categories: catCount,
    collections: colCount,
    products: prodCount,
    variants: varCount,
    images: imgCount,
  });
}

main()
  .catch((err) => {
    console.error("Catalog seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
