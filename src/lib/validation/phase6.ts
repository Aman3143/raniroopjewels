import { z } from "zod";
import {
  validateSafeImageUrl,
  validateSafeStorageKey,
} from "@/lib/media/validation";

const slugSchema = z
  .string()
  .trim()
  .min(2, "Slug must be at least 2 characters.")
  .max(120)
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Slug must use lowercase letters, numbers, and hyphens only."
  );

const optionalSafeUrlSchema = z
  .string()
  .trim()
  .max(500)
  .optional()
  .nullable()
  .transform((val) => (val ? validateSafeImageUrl(val) : null));

const requiredSafeUrlSchema = z
  .string()
  .trim()
  .min(1, "Image URL is required.")
  .max(500)
  .transform((val) => validateSafeImageUrl(val));

const optionalStorageKeySchema = z
  .string()
  .trim()
  .max(260)
  .optional()
  .nullable()
  .transform((val) => (val ? validateSafeStorageKey(val) : null));

export const categoryPayloadSchema = z
  .object({
    name: z.string().trim().min(2, "Category name is required.").max(100),
    slug: slugSchema,
    description: z.string().trim().max(500).optional().nullable(),
    imageUrl: optionalSafeUrlSchema,
    imageStorageKey: optionalStorageKeySchema,
    imageAlt: z.string().trim().max(200).optional().nullable(),
    parentId: z.string().trim().min(1).optional().nullable(),
    sortOrder: z.coerce.number().int().min(0).max(9999).optional().default(0),
    isActive: z.boolean().optional().default(true),
  })
  .strict();

export const updateCategorySchema = categoryPayloadSchema.partial().strict();

export const collectionPayloadSchema = z
  .object({
    name: z.string().trim().min(2, "Collection name is required.").max(100),
    slug: slugSchema,
    type: z
      .enum(["OCCASION", "MERCHANDISING"])
      .optional()
      .default("MERCHANDISING"),
    description: z.string().trim().max(600).optional().nullable(),
    bannerUrl: optionalSafeUrlSchema,
    bannerStorageKey: optionalStorageKeySchema,
    bannerAlt: z.string().trim().max(200).optional().nullable(),
    sortOrder: z.coerce.number().int().min(0).max(9999).optional().default(0),
    isActive: z.boolean().optional().default(true),
    productIds: z.array(z.string().trim().min(1)).max(200).optional(),
  })
  .strict();

export const updateCollectionSchema = collectionPayloadSchema.partial().strict();

export const bannerPayloadSchema = z
  .object({
    placement: z.enum([
      "HERO",
      "FEATURED_EDIT",
      "GIFTING_SPOTLIGHT",
      "PROMO_STRIP",
      "CUSTOM_HAMPER",
    ]),
    title: z.string().trim().min(2, "Banner title is required.").max(140),
    subtitle: z.string().trim().max(400).optional().nullable(),
    badgeText: z.string().trim().max(80).optional().nullable(),
    ctaText: z.string().trim().max(80).optional().nullable(),
    ctaLink: z
      .string()
      .trim()
      .max(300)
      .optional()
      .nullable()
      .refine(
        (val) => !val || val.startsWith("/") || val.startsWith("https://"),
        "CTA link must start with / or https://."
      ),
    desktopImageUrl: requiredSafeUrlSchema,
    desktopStorageKey: optionalStorageKeySchema,
    mobileImageUrl: optionalSafeUrlSchema,
    mobileStorageKey: optionalStorageKeySchema,
    altText: z.string().trim().max(200).optional().nullable(),
    sortOrder: z.coerce.number().int().min(0).max(9999).optional().default(0),
    isActive: z.boolean().optional().default(true),
  })
  .strict();

export const updateBannerSchema = bannerPayloadSchema.partial().strict();
