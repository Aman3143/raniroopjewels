import { z } from "zod";
import {
  emailSchema,
  fullNameSchema,
  indianPhoneSchema,
  optionalIndianPhoneSchema,
} from "@/lib/validation/primitives";

export const customHamperEnquirySchema = z
  .object({
    customerName: fullNameSchema,
    email: emailSchema,
    phone: indianPhoneSchema,
    occasion: z
      .string()
      .trim()
      .min(2, "Please select or specify the occasion.")
      .max(120),
    estimatedQuantity: z.coerce
      .number()
      .int("Quantity must be a whole number.")
      .min(1, "Quantity must be at least 1.")
      .max(10_000, "Maximum quantity is 10,000.")
      .optional()
      .nullable(),
    targetDate: z
      .string()
      .trim()
      .optional()
      .nullable()
      .refine(
        (val) => !val || !Number.isNaN(Date.parse(val)),
        "Enter a valid target date."
      ),
    budgetRange: z.string().trim().max(120).optional().nullable(),
    preferencesNotes: z.string().trim().max(2000).optional().nullable(),
  })
  .strict();

export const contactEnquirySchema = z
  .object({
    name: fullNameSchema,
    email: emailSchema,
    phone: optionalIndianPhoneSchema,
    subject: z
      .string()
      .trim()
      .min(3, "Subject must be at least 3 characters.")
      .max(160),
    message: z
      .string()
      .trim()
      .min(10, "Message must be at least 10 characters.")
      .max(3000, "Message cannot exceed 3,000 characters."),
  })
  .strict();

export const trackOrderSchema = z
  .object({
    orderNumber: z
      .string()
      .trim()
      .min(4, "Enter a valid order number.")
      .max(64),
    contact: z
      .string()
      .trim()
      .min(5, "Enter the email address or 10-digit phone used at checkout.")
      .max(160),
  })
  .strict();

export const adminUpdateHamperSchema = z
  .object({
    status: z
      .enum(["NEW", "CONTACTED", "QUOTED", "CONFIRMED", "CLOSED"])
      .optional(),
    adminNotes: z.string().trim().max(2000).nullable().optional(),
  })
  .strict();

export const adminUpdateContactSchema = z
  .object({
    status: z.enum(["NEW", "RESOLVED"]),
  })
  .strict();

export const updateProfileSchema = z
  .object({
    name: fullNameSchema,
    phone: optionalIndianPhoneSchema,
  })
  .strict();
