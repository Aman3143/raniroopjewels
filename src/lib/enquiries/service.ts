import crypto from "crypto";
import { ContactStatus, EnquiryStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { serializePaise } from "@/lib/money";
import {
  adminUpdateContactSchema,
  adminUpdateHamperSchema,
  contactEnquirySchema,
  customHamperEnquirySchema,
  trackOrderSchema,
} from "@/lib/validation/enquiries";

function generateHamperReferenceCode(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `RRH-${year}-${suffix}`;
}

function normalizeDigits(raw: string): string {
  return raw.replace(/\D/g, "").slice(-10);
}

// ============================================================================
// PUBLIC / CUSTOMER ENQUIRIES
// ============================================================================

export async function createCustomHamperEnquiry(input: unknown) {
  const data = customHamperEnquirySchema.parse(input);

  const enquiry = await prisma.customHamperEnquiry.create({
    data: {
      referenceCode: generateHamperReferenceCode(),
      customerName: data.customerName,
      email: data.email,
      phone: data.phone,
      occasion: data.occasion,
      estimatedQuantity: data.estimatedQuantity ?? null,
      targetDate: data.targetDate ? new Date(data.targetDate) : null,
      budgetRange: data.budgetRange || null,
      preferencesNotes: data.preferencesNotes || null,
      status: EnquiryStatus.NEW,
    },
  });

  return {
    id: enquiry.id,
    referenceCode: enquiry.referenceCode,
    customerName: enquiry.customerName,
    email: enquiry.email,
    occasion: enquiry.occasion,
    estimatedQuantity: enquiry.estimatedQuantity,
    targetDate: enquiry.targetDate,
    budgetRange: enquiry.budgetRange,
    status: enquiry.status,
    createdAt: enquiry.createdAt,
  };
}

export async function createContactEnquiry(input: unknown) {
  const data = contactEnquirySchema.parse(input);

  const enquiry = await prisma.contactEnquiry.create({
    data: {
      name: data.name,
      email: data.email,
      phone: data.phone ? data.phone : null,
      subject: data.subject,
      message: data.message,
      status: ContactStatus.NEW,
    },
  });

  return {
    id: enquiry.id,
    name: enquiry.name,
    email: enquiry.email,
    subject: enquiry.subject,
    status: enquiry.status,
    createdAt: enquiry.createdAt,
  };
}

/**
 * Lists ONLY the authenticated customer's own enquiries (matched strictly by
 * server-verified session email). Never exposes internal `adminNotes`.
 */
export async function listCustomerEnquiries(userEmail: string) {
  const normalizedEmail = userEmail.trim().toLowerCase();

  const [hampers, contacts] = await Promise.all([
    prisma.customHamperEnquiry.findMany({
      where: { email: { equals: normalizedEmail, mode: "insensitive" } },
      orderBy: { createdAt: "desc" },
      take: 30,
      select: {
        id: true,
        referenceCode: true,
        occasion: true,
        estimatedQuantity: true,
        targetDate: true,
        budgetRange: true,
        preferencesNotes: true,
        status: true,
        createdAt: true,
      },
    }),
    prisma.contactEnquiry.findMany({
      where: { email: { equals: normalizedEmail, mode: "insensitive" } },
      orderBy: { createdAt: "desc" },
      take: 30,
      select: {
        id: true,
        subject: true,
        message: true,
        status: true,
        createdAt: true,
      },
    }),
  ]);

  return { hampers, contacts };
}

// ============================================================================
// PUBLIC ORDER TRACKING (VERIFIED BY ORDER NUMBER + EMAIL OR PHONE)
// ============================================================================

export async function trackPublicOrder(input: unknown) {
  const data = trackOrderSchema.parse(input);

  const order = await prisma.order.findUnique({
    where: { orderNumber: data.orderNumber.toUpperCase() },
    include: {
      items: {
        select: {
          id: true,
          titleSnapshot: true,
          variantSnapshot: true,
          quantity: true,
        },
      },
      shipment: {
        select: {
          courierName: true,
          trackingNumber: true,
          trackingUrl: true,
          shippedAt: true,
          deliveredAt: true,
        },
      },
    },
  });

  if (!order) {
    throw new AppError(
      "No matching order found. Please check your order number and contact details.",
      404,
      "ORDER_NOT_FOUND"
    );
  }

  const contactInput = data.contact.trim().toLowerCase();
  const emailMatch = order.customerEmail.trim().toLowerCase() === contactInput;
  const inputDigits = normalizeDigits(contactInput);
  const phoneMatch =
    inputDigits.length === 10 &&
    normalizeDigits(order.customerPhone) === inputDigits;

  if (!emailMatch && !phoneMatch) {
    // Same generic 404 prevents order-number enumeration
    throw new AppError(
      "No matching order found. Please check your order number and contact details.",
      404,
      "ORDER_NOT_FOUND"
    );
  }

  // Return PII-safe tracking summary (no street address, no adminNotes)
  return {
    orderNumber: order.orderNumber,
    status: order.status,
    paymentStatus: order.paymentStatus,
    totalInPaise: serializePaise(order.totalInPaise),
    totalINR: Number(order.totalInPaise) / 100,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    itemCount: order.items.reduce((sum, i) => sum + i.quantity, 0),
    items: order.items.map((i) => ({
      id: i.id,
      productNameSnapshot: i.titleSnapshot,
      variantNameSnapshot: i.variantSnapshot,
      quantity: i.quantity,
    })),
    shipment: order.shipment,
  };
}

// ============================================================================
// ADMIN ENQUIRY PIPELINE
// ============================================================================

export async function listAdminHamperEnquiries(filter?: {
  status?: string;
  q?: string;
}) {
  const where: Prisma.CustomHamperEnquiryWhereInput = {};
  if (filter?.status && filter.status !== "all") {
    where.status = filter.status as EnquiryStatus;
  }
  if (filter?.q) {
    where.OR = [
      { referenceCode: { contains: filter.q, mode: "insensitive" } },
      { customerName: { contains: filter.q, mode: "insensitive" } },
      { email: { contains: filter.q, mode: "insensitive" } },
      { occasion: { contains: filter.q, mode: "insensitive" } },
    ];
  }

  return prisma.customHamperEnquiry.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 50,
  });
}

export async function updateAdminHamperEnquiry(id: string, input: unknown) {
  const data = adminUpdateHamperSchema.parse(input);
  const existing = await prisma.customHamperEnquiry.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError("Custom hamper enquiry not found.", 404, "NOT_FOUND");
  }

  return prisma.customHamperEnquiry.update({
    where: { id },
    data: {
      ...(data.status ? { status: data.status as EnquiryStatus } : {}),
      ...(data.adminNotes !== undefined ? { adminNotes: data.adminNotes } : {}),
    },
  });
}

export async function listAdminContactEnquiries(filter?: {
  status?: string;
  q?: string;
}) {
  const where: Prisma.ContactEnquiryWhereInput = {};
  if (filter?.status && filter.status !== "all") {
    where.status = filter.status as ContactStatus;
  }
  if (filter?.q) {
    where.OR = [
      { name: { contains: filter.q, mode: "insensitive" } },
      { email: { contains: filter.q, mode: "insensitive" } },
      { subject: { contains: filter.q, mode: "insensitive" } },
    ];
  }

  return prisma.contactEnquiry.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 50,
  });
}

export async function updateAdminContactEnquiry(id: string, input: unknown) {
  const data = adminUpdateContactSchema.parse(input);
  const existing = await prisma.contactEnquiry.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError("Contact enquiry not found.", 404, "NOT_FOUND");
  }

  return prisma.contactEnquiry.update({
    where: { id },
    data: { status: data.status as ContactStatus },
  });
}
