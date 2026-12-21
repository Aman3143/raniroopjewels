import { z } from "zod";

/**
 * Shared client + server validation primitives for Rani Roop Ornaments.
 * Enforces consistent Indian mobile, email, password, PIN code, and name rules
 * across every frontend form and backend API route.
 */

export const indianPhoneSchema = z
  .string()
  .trim()
  .regex(
    /^[6-9][0-9]{9}$/,
    "Enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9."
  )
  .refine(
    (val) => !/^(\d)\1{9}$/.test(val),
    "Enter a valid Indian mobile number (cannot be all identical digits)."
  );

export const optionalIndianPhoneSchema = z
  .union([z.literal(""), z.null(), indianPhoneSchema])
  .optional()
  .transform((val) => (val && val.trim() ? val.trim() : null));

export const emailSchema = z
  .string()
  .trim()
  .min(1, "Email address is required.")
  .max(255, "Email address is too long.")
  .refine((val) => !/\s/.test(val), "Email address cannot contain spaces.")
  .refine(
    (val) => (val.match(/@/g) ?? []).length === 1,
    "Enter a valid email address with a single @ symbol."
  )
  .refine(
    (val) => /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(val),
    "Enter a valid email address with a domain extension (e.g. name@example.com)."
  )
  .pipe(z.string().email("Enter a valid email address."))
  .transform((val) => val.toLowerCase());

export const strongPasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters long.")
  .max(128, "Password cannot exceed 128 characters.")
  .refine(
    (val) => val.trim().length > 0,
    "Password cannot be empty or whitespace only."
  )
  .regex(/[A-Z]/, "Password must include at least one uppercase letter.")
  .regex(/[a-z]/, "Password must include at least one lowercase letter.")
  .regex(/[0-9]/, "Password must include at least one number.")
  .regex(
    /[^A-Za-z0-9\s]/,
    "Password must include at least one special character (e.g. @, #, !, $)."
  );

export const fullNameSchema = z
  .string()
  .trim()
  .min(2, "Full name must be at least 2 characters.")
  .max(100, "Full name cannot exceed 100 characters.");

export const indianPincodeSchema = z
  .string()
  .trim()
  .regex(/^[1-9][0-9]{5}$/, "Enter a valid 6-digit Indian PIN code.");

export function getFirstZodError(
  schema: z.ZodTypeAny,
  value: unknown
): string | null {
  const res = schema.safeParse(value);
  if (res.success) return null;
  return res.error.issues[0]?.message ?? "Invalid value.";
}
