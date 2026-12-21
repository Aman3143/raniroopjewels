import { z } from "zod";
import {
  emailSchema,
  fullNameSchema,
  indianPhoneSchema,
  indianPincodeSchema,
  strongPasswordSchema,
} from "@/lib/validation/primitives";

export {
  emailSchema,
  fullNameSchema,
  indianPhoneSchema,
  indianPincodeSchema,
  strongPasswordSchema,
};

export const registerSchema = z
  .object({
    name: fullNameSchema,
    email: emailSchema,
    phone: indianPhoneSchema.optional(),
    password: strongPasswordSchema,
    confirmPassword: z.string().optional(),
  })
  .strict() // Rejects unknown fields such as client-supplied `role`
  .refine(
    (data) =>
      data.confirmPassword === undefined ||
      data.password === data.confirmPassword,
    {
      message: "Passwords do not match.",
      path: ["confirmPassword"],
    }
  );

/**
 * Login validation:
 * - Trims & lowercases email.
 * - NEVER trims, modifies, or applies registration strength rules to password
 *   so existing registered users can always sign in safely.
 */
export const loginSchema = z
  .object({
    email: emailSchema,
    password: z.string().min(1, "Password is required.").max(128),
  })
  .strict();

export const addressSchema = z
  .object({
    label: z.string().trim().max(40).optional().nullable(),
    fullName: fullNameSchema,
    phone: indianPhoneSchema,
    line1: z
      .string()
      .trim()
      .min(4, "Address line 1 must be at least 4 characters.")
      .max(200),
    line2: z.string().trim().max(200).optional().nullable(),
    landmark: z.string().trim().max(120).optional().nullable(),
    city: z
      .string()
      .trim()
      .min(2, "City must be at least 2 characters.")
      .max(80),
    state: z
      .string()
      .trim()
      .min(2, "State must be at least 2 characters.")
      .max(80),
    pincode: indianPincodeSchema,
    country: z.string().trim().min(2).max(80).optional().default("India"),
    isDefault: z.boolean().optional().default(false),
  })
  .strict();

export const updateAddressSchema = addressSchema.partial().strict();
