import { z } from "zod";

const imageUrlSchema = z
  .string()
  .trim()
  .min(1, "Image URL is required.")
  .max(2048)
  .refine(
    (val) =>
      val.startsWith("/images/") ||
      val.startsWith("https://") ||
      val.startsWith("http://localhost"),
    "Image URL must be an HTTPS CDN URL or an existing /images/ asset path."
  );

export const adminVariantInputSchema = z
  .object({
    id: z.string().trim().optional(),
    sku: z
      .string()
      .trim()
      .min(2, "SKU must be at least 2 characters.")
      .max(64)
      .regex(/^[A-Za-z0-9_-]+$/, "SKU can only contain letters, numbers, hyphens, and underscores."),
    name: z.string().trim().min(1, "Variant name is required.").max(80),
    priceINR: z
      .number()
      .finite("Selling price must be a valid number.")
      .min(0, "Selling price cannot be negative.")
      .max(10_000_000),
    compareAtPriceINR: z
      .number()
      .finite("Original price must be a valid number.")
      .min(0, "Original price cannot be negative.")
      .max(10_000_000)
      .nullable()
      .optional(),
    stockQty: z.number().int().min(0, "Stock cannot be negative.").max(1_000_000),
    lowStockThreshold: z.number().int().min(0).max(10_000).optional().default(5),
    isDefault: z.boolean().optional().default(false),
    isActive: z.boolean().optional().default(true),
    attributes: z.record(z.string(), z.unknown()).nullable().optional(),
  })
  .strict();

export const adminImageInputSchema = z
  .object({
    id: z.string().trim().optional(),
    url: imageUrlSchema,
    storageKey: z.string().trim().max(512).nullable().optional(),
    altText: z.string().trim().max(200).nullable().optional(),
    sortOrder: z.number().int().min(0).max(1000).optional().default(0),
    isPrimary: z.boolean().optional().default(false),
    mimeType: z.string().trim().max(64).nullable().optional(),
    fileSizeBytes: z.number().int().positive().nullable().optional(),
  })
  .strict();

export const adminProductPayloadSchema = z
  .object({
    title: z.string().trim().min(2, "Product name is required.").max(180),
    slug: z
      .string()
      .trim()
      .min(2, "Slug is required.")
      .max(180)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be lowercase letters, numbers, and hyphens."),
    shortDescription: z.string().trim().max(500).nullable().optional(),
    description: z.string().trim().max(5000).nullable().optional(),
    categoryId: z.string().trim().min(1, "Category is required."),
    collectionIds: z.array(z.string().trim().min(1)).optional().default([]),
    status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]).default("DRAFT"),
    isFeatured: z.boolean().optional().default(false),
    isAntiTarnish: z.boolean().optional().default(false),
    careInstructions: z.string().trim().max(2000).nullable().optional(),
    specifications: z.record(z.string(), z.unknown()).nullable().optional(),
    variants: z
      .array(adminVariantInputSchema)
      .min(1, "At least one product variant (SKU & price) is required.")
      .max(30),
    images: z.array(adminImageInputSchema).max(20).optional().default([]),
  })
  .strict();

export const adminProductListQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  categoryId: z.string().trim().optional(),
  status: z.enum(["all", "DRAFT", "ACTIVE", "ARCHIVED"]).optional().default("all"),
  stock: z
    .enum(["all", "in_stock", "low_stock", "out_of_stock"])
    .optional()
    .default("all"),
  page: z.coerce.number().int().min(1).max(500).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(20),
});

export const adminStockAdjustSchema = z
  .object({
    variantId: z.string().trim().min(1),
    changeQty: z.number().int().refine((n) => n !== 0, "Adjustment cannot be zero."),
    referenceId: z.string().trim().max(120).optional(),
  })
  .strict();

export const adminStatusQuickPatchSchema = z
  .object({
    status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]),
  })
  .strict();
