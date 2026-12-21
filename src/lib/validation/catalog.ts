import { z } from "zod";

export const productListQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  category: z.string().trim().max(80).optional(),
  collection: z.string().trim().max(80).optional(),
  minPrice: z.coerce.number().int().min(0).max(10_000_000).optional(), // INR rupees
  maxPrice: z.coerce.number().int().min(0).max(10_000_000).optional(), // INR rupees
  sort: z
    .enum(["featured", "newest", "priceAsc", "priceDesc"])
    .optional()
    .default("featured"),
  page: z.coerce.number().int().min(1).max(500).optional().default(1),
  limit: z.coerce.number().int().min(1).max(48).optional().default(16),
});

export type ProductListQuery = z.infer<typeof productListQuerySchema>;

export const addCartItemSchema = z
  .object({
    variantId: z.string().trim().min(1, "Variant ID is required."),
    quantity: z.number().int().min(1).max(50).optional().default(1),
    giftNote: z.string().trim().max(200).optional(),
  })
  .strict();

export const updateCartItemSchema = z
  .object({
    quantity: z.number().int().min(0).max(50),
  })
  .strict();

export const updateCartMetaSchema = z
  .object({
    giftNote: z.string().trim().max(200).nullable().optional(),
  })
  .strict();

export const cartQueryOptionsSchema = z.object({
  coupon: z.string().trim().max(32).optional(),
  giftWrap: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
});

export const wishlistAddSchema = z
  .object({
    productId: z.string().trim().min(1, "Product ID is required."),
  })
  .strict();
