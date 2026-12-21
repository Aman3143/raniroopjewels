import { z } from "zod";
import { addressSchema, emailSchema } from "@/lib/validation/auth";

export const createCheckoutOrderSchema = z
  .object({
    idempotencyKey: z
      .string()
      .trim()
      .min(8, "Idempotency key is required.")
      .max(128),
    addressId: z.string().trim().min(1).optional(),
    shippingAddress: addressSchema.optional(),
    customerEmail: emailSchema.optional(),
    couponCode: z.string().trim().max(32).optional(),
    giftWrap: z.boolean().optional().default(false),
    giftNote: z.string().trim().max(200).optional(),
  })
  .strict()
  .refine((data) => Boolean(data.addressId || data.shippingAddress), {
    message: "Provide either a saved addressId or a complete shippingAddress.",
    path: ["shippingAddress"],
  });

export const verifyRazorpayPaymentSchema = z
  .object({
    orderNumber: z.string().trim().min(3).max(64),
    razorpayOrderId: z.string().trim().min(3).max(128),
    razorpayPaymentId: z.string().trim().min(3).max(128),
    razorpaySignature: z.string().trim().min(16).max(256),
  })
  .strict();

export const cancelOrderSchema = z
  .object({
    reason: z.string().trim().min(3).max(300).optional(),
  })
  .strict();

export const adminUpdateOrderSchema = z
  .object({
    status: z
      .enum([
        "PENDING_PAYMENT",
        "CONFIRMED",
        "PACKED",
        "SHIPPED",
        "DELIVERED",
        "CANCELLED",
        "REFUND_REQUIRED",
      ])
      .optional(),
    adminNotes: z.string().trim().max(1000).nullable().optional(),
    courierName: z.string().trim().max(100).nullable().optional(),
    trackingNumber: z.string().trim().max(120).nullable().optional(),
    trackingUrl: z.string().trim().url().max(500).nullable().optional(),
  })
  .strict();

export const adminRefundSchema = z
  .object({
    reason: z.string().trim().min(3, "Refund reason is required.").max(300),
    amountINR: z.number().positive().max(10_000_000).optional(),
    idempotencyKey: z.string().trim().min(8).max(128).optional(),
  })
  .strict();
