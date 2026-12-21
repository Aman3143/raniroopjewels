import { describe, it, expect, beforeAll, afterAll } from "vitest";
import {
  ContactStatus,
  EnquiryStatus,
  OrderStatus,
  PaymentStatus,
} from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  createContactEnquiry,
  createCustomHamperEnquiry,
  listAdminContactEnquiries,
  listAdminHamperEnquiries,
  listCustomerEnquiries,
  trackPublicOrder,
  updateAdminContactEnquiry,
  updateAdminHamperEnquiry,
} from "@/lib/enquiries/service";
import { requireAdmin } from "@/lib/auth/guards";

const TAG = `p5-${Date.now()}`;
const emailA = `${TAG}-a@example.com`;
const emailB = `${TAG}-b@example.com`;
const orderNum = `RRO-TEST-${TAG.toUpperCase()}`;

let hamperAId = "";
let hamperBId = "";
let contactAId = "";
let contactBId = "";
let orderId = "";

describe("Phase 5 — Enquiries, Customer Isolation, Order Tracking & Admin Pipeline", () => {
  beforeAll(async () => {
    const order = await prisma.order.create({
      data: {
        orderNumber: orderNum,
        customerEmail: emailA,
        customerPhone: "9876543210",
        shippingAddressSnapshot: {
          fullName: "Meera Kapoor",
          phone: "9876543210",
          line1: "12 Secret Private Lane",
          city: "Jaipur",
          state: "Rajasthan",
          pincode: "302006",
        },
        subtotalInPaise: BigInt(149900),
        shippingInPaise: BigInt(0),
        taxInPaise: BigInt(0),
        discountInPaise: BigInt(0),
        totalInPaise: BigInt(149900),
        status: OrderStatus.SHIPPED,
        paymentStatus: PaymentStatus.PAID,
        adminNotes: "CONFIDENTIAL INTERNAL NOTE",
        shipment: {
          create: {
            courierName: "BlueDart",
            trackingNumber: `BD-${TAG}`,
            trackingUrl: "https://bluedart.example/track/123",
            shippedAt: new Date(),
          },
        },
      },
    });
    orderId = order.id;
  });

  afterAll(async () => {
    const hamperIds = [hamperAId, hamperBId].filter(Boolean);
    if (hamperIds.length > 0) {
      await prisma.customHamperEnquiry.deleteMany({
        where: { id: { in: hamperIds } },
      });
    }
    const contactIds = [contactAId, contactBId].filter(Boolean);
    if (contactIds.length > 0) {
      await prisma.contactEnquiry.deleteMany({
        where: { id: { in: contactIds } },
      });
    }
    if (orderId) {
      await prisma.shipment.deleteMany({ where: { orderId } });
      await prisma.order.deleteMany({ where: { id: orderId } });
    }
  });

  it("1. Validates and persists custom hamper enquiries with unique RRH reference codes", async () => {
    await expect(
      createCustomHamperEnquiry({
        customerName: "Meera",
        email: "not-an-email",
        phone: "123",
        occasion: "Wedding",
      })
    ).rejects.toThrow();

    const hA = await createCustomHamperEnquiry({
      customerName: "Meera Kapoor",
      email: emailA,
      phone: "9876543210",
      occasion: "Wedding Return Gifts",
      estimatedQuantity: 50,
      budgetRange: "₹800-₹1200",
      preferencesNotes: "Ivory velvet boxes with gold ribbon",
    });
    hamperAId = hA.id;

    const hB = await createCustomHamperEnquiry({
      customerName: "Riya Verma",
      email: emailB,
      phone: "9876501234",
      occasion: "Birthday Gifting",
      estimatedQuantity: 10,
    });
    hamperBId = hB.id;

    expect(hA.referenceCode).toMatch(/^RRH-\d{4}-[A-F0-9]{6}$/);
    expect(hB.referenceCode).not.toBe(hA.referenceCode);
    expect(hA.status).toBe(EnquiryStatus.NEW);
  });

  it("2. Validates and persists contact support enquiries", async () => {
    await expect(
      createContactEnquiry({
        name: "Meera",
        email: emailA,
        subject: "Hi",
        message: "Short",
      })
    ).rejects.toThrow();

    const cA = await createContactEnquiry({
      name: "Meera Kapoor",
      email: emailA,
      phone: "9876543210",
      subject: "Anti-tarnish care question",
      message: "Can I wear the champagne necklace during light monsoon travel?",
    });
    contactAId = cA.id;

    const cB = await createContactEnquiry({
      name: "Riya Verma",
      email: emailB,
      subject: "Bulk order invoice",
      message: "Do you provide GST invoices for corporate gifting orders?",
    });
    contactBId = cB.id;

    expect(cA.status).toBe(ContactStatus.NEW);
  });

  it("3. Allows Admin to update hamper/contact status & notes, and enforces customer isolation + hides adminNotes", async () => {
    // Unauthenticated callers are blocked by requireAdmin (401 UNAUTHORIZED)
    await expect(requireAdmin(null)).rejects.toThrow(/Authentication required/i);

    // Admin updates hamper A with internal note
    const updatedHamper = await updateAdminHamperEnquiry(hamperAId, {
      status: "QUOTED",
      adminNotes: "INTERNAL_MARGIN_NOTE_DO_NOT_EXPOSE",
    });
    expect(updatedHamper.status).toBe(EnquiryStatus.QUOTED);
    expect(updatedHamper.adminNotes).toBe("INTERNAL_MARGIN_NOTE_DO_NOT_EXPOSE");

    // Admin resolves contact A
    const updatedContact = await updateAdminContactEnquiry(contactAId, {
      status: "RESOLVED",
    });
    expect(updatedContact.status).toBe(ContactStatus.RESOLVED);

    // Admin listing sees both A and B
    const adminHampers = await listAdminHamperEnquiries({ q: TAG });
    expect(adminHampers.length).toBeGreaterThanOrEqual(2);
    const adminContacts = await listAdminContactEnquiries({ q: TAG });
    expect(adminContacts.length).toBeGreaterThanOrEqual(2);

    // Customer A sees ONLY their own enquiries and NEVER adminNotes or Customer B's data
    const custA = await listCustomerEnquiries(emailA);
    expect(custA.hampers.map((h) => h.id)).toEqual([hamperAId]);
    expect(custA.contacts.map((c) => c.id)).toEqual([contactAId]);
    expect("adminNotes" in (custA.hampers[0] as Record<string, unknown>)).toBe(
      false
    );

    // Customer B sees ONLY Customer B's enquiries
    const custB = await listCustomerEnquiries(emailB);
    expect(custB.hampers.map((h) => h.id)).toEqual([hamperBId]);
    expect(custB.contacts.map((c) => c.id)).toEqual([contactBId]);
  });

  it("4. Tracks public orders by orderNumber + email/phone and blocks mismatched contacts or PII leakage", async () => {
    // Match by email
    const byEmail = await trackPublicOrder({
      orderNumber: orderNum,
      contact: emailA,
    });
    expect(byEmail.orderNumber).toBe(orderNum);
    expect(byEmail.status).toBe(OrderStatus.SHIPPED);
    expect(byEmail.shipment?.courierName).toBe("BlueDart");
    expect(byEmail.shipment?.trackingNumber).toBe(`BD-${TAG}`);
    // Never leaks adminNotes or street address
    expect("adminNotes" in (byEmail as Record<string, unknown>)).toBe(false);
    expect("shippingAddressSnapshot" in (byEmail as Record<string, unknown>)).toBe(
      false
    );

    // Match by 10-digit phone
    const byPhone = await trackPublicOrder({
      orderNumber: orderNum,
      contact: "+91 98765 43210",
    });
    expect(byPhone.orderNumber).toBe(orderNum);

    // Mismatched email -> generic 404 (prevents enumeration)
    await expect(
      trackPublicOrder({
        orderNumber: orderNum,
        contact: emailB,
      })
    ).rejects.toThrow(/No matching order found/i);
  });
});
