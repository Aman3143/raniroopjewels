import { describe, it, expect } from "vitest";
import {
  emailSchema,
  indianPhoneSchema,
  indianPincodeSchema,
  strongPasswordSchema,
} from "@/lib/validation/primitives";
import {
  addressSchema,
  loginSchema,
  registerSchema,
} from "@/lib/validation/auth";
import {
  contactEnquirySchema,
  customHamperEnquirySchema,
} from "@/lib/validation/enquiries";
import { adminProductPayloadSchema } from "@/lib/validation/admin-product";
import { bannerPayloadSchema, categoryPayloadSchema } from "@/lib/validation/phase6";

describe("Complete Form Validation Suite (Frontend & Backend Shared Zod Schemas)", () => {
  describe("1. Indian Mobile Phone Validation", () => {
    it("accepts valid 10-digit Indian mobile numbers starting with 6-9 (trims whitespace)", () => {
      expect(indianPhoneSchema.parse("9876543210")).toBe("9876543210");
      expect(indianPhoneSchema.parse("8765432109")).toBe("8765432109");
      expect(indianPhoneSchema.parse("  7654321098  ")).toBe("7654321098");
      expect(indianPhoneSchema.parse("6123456789")).toBe("6123456789");
    });

    it("rejects 9 digits, 11 digits, letters, symbols, invalid start digits, empty, whitespace, zeros, and repeated identical digits", () => {
      const invalidPhones = [
        "987654321",     // 9 digits
        "98765432101",   // 11 digits
        "919876543210",  // 12 digits
        "98765abc10",    // letters
        "98765-4321",    // special characters
        "+919876543210", // unstripped prefix (>10 chars)
        "1234567890",    // starts with 1
        "5987654321",    // starts with 5
        "",              // empty
        "          ",    // whitespace only
        "0000000000",    // all zeros
        "9999999999",    // repeated identical digits
      ];
      for (const phone of invalidPhones) {
        expect(indianPhoneSchema.safeParse(phone).success).toBe(false);
      }
    });
  });

  describe("2. Email Validation & Normalization", () => {
    it("accepts valid Gmail, Yahoo, and custom domains and normalizes whitespace/case", () => {
      expect(emailSchema.parse("aman@gmail.com")).toBe("aman@gmail.com");
      expect(emailSchema.parse("user123@yahoo.com")).toBe("user123@yahoo.com");
      expect(emailSchema.parse("  Founder@RaniRoop.IN  ")).toBe(
        "founder@raniroop.in"
      );
    });

    it("rejects missing @, missing domain, missing extension, missing username, multiple @, spaces, and empty", () => {
      const invalidEmails = [
        "aman@gmail",      // missing extension
        "aman.com",        // missing @
        "@gmail.com",      // missing username
        "aman@",           // missing domain
        "aman gmail.com",  // spaces
        "aman@@gmail.com", // multiple @
        "aman @gmail.com", // internal space
        "",                // empty
        "   ",             // whitespace
      ];
      for (const email of invalidEmails) {
        expect(emailSchema.safeParse(email).success).toBe(false);
      }
    });
  });

  describe("3. Password Strength & Login Compatibility", () => {
    it("enforces strong password rules on registration", () => {
      expect(strongPasswordSchema.safeParse("RaniRoop@2026").success).toBe(true);
      expect(strongPasswordSchema.safeParse("Ab1@").success).toBe(false);            // too short
      expect(strongPasswordSchema.safeParse("raniroop@2026").success).toBe(false);   // missing uppercase
      expect(strongPasswordSchema.safeParse("RANIROOP@2026").success).toBe(false);   // missing lowercase
      expect(strongPasswordSchema.safeParse("RaniRoop@!").success).toBe(false);      // missing digit
      expect(strongPasswordSchema.safeParse("RaniRoop2026").success).toBe(false);    // missing special char
      expect(strongPasswordSchema.safeParse("").success).toBe(false);                // empty
      expect(strongPasswordSchema.safeParse("        ").success).toBe(false);        // whitespace only
    });

    it("checks confirmPassword match on registerSchema and rejects client-supplied role", () => {
      const mismatch = registerSchema.safeParse({
        name: "Ananya",
        email: "ananya@gmail.com",
        phone: "9876543210",
        password: "StrongPass@2026",
        confirmPassword: "DifferentPass@2026",
      });
      expect(mismatch.success).toBe(false);

      const privilegeEscalation = registerSchema.safeParse({
        name: "Ananya",
        email: "ananya@gmail.com",
        password: "StrongPass@2026",
        role: "ADMIN",
      });
      expect(privilegeEscalation.success).toBe(false);
    });

    it("does NOT trim password or enforce registration complexity on loginSchema (preserves existing accounts)", () => {
      const parsed = loginSchema.parse({
        email: "  LegacyUser@Gmail.com ",
        password: " legacypass ",
      });
      expect(parsed.email).toBe("legacyuser@gmail.com");
      expect(parsed.password).toBe(" legacypass ");

      expect(
        loginSchema.safeParse({ email: "user@gmail.com", password: "" }).success
      ).toBe(false);
    });
  });

  describe("4. Address, Enquiry & Admin Form Validation", () => {
    it("validates 6-digit Indian PIN codes and rejects phone numbers or invalid PINs", () => {
      expect(indianPincodeSchema.parse("302006")).toBe("302006");
      expect(indianPincodeSchema.safeParse("012345").success).toBe(false);     // starts with 0
      expect(indianPincodeSchema.safeParse("30200").success).toBe(false);      // 5 digits
      expect(indianPincodeSchema.safeParse("9876543210").success).toBe(false); // phone as PIN
      expect(indianPincodeSchema.safeParse("30200a").success).toBe(false);     // letters

      const blankAddr = addressSchema.safeParse({
        fullName: "   ",
        phone: "9876543210",
        line1: "   ",
        city: "Jaipur",
        state: "Rajasthan",
        pincode: "302006",
      });
      expect(blankAddr.success).toBe(false);
    });

    it("rejects whitespace-only or oversized contact & custom hamper enquiries", () => {
      expect(
        contactEnquirySchema.safeParse({
          name: "Ananya",
          email: "ananya@gmail.com",
          phone: "1234567890", // invalid Indian mobile
          subject: "Help",
          message: "Need help with my order please.",
        }).success
      ).toBe(false);

      expect(
        contactEnquirySchema.safeParse({
          name: "Ananya",
          email: "ananya@gmail.com",
          subject: "Help",
          message: "A".repeat(3001), // oversized
        }).success
      ).toBe(false);

      expect(
        customHamperEnquirySchema.safeParse({
          customerName: "  ",
          email: "ananya@gmail.com",
          phone: "9876543210",
          occasion: "Wedding",
        }).success
      ).toBe(false);
    });

    it("rejects negative prices, negative stock, invalid slugs, and invalid URLs in Admin schemas", () => {
      const badProduct = adminProductPayloadSchema.safeParse({
        title: "Gold Ring",
        slug: "Bad Slug!",
        categoryId: "cat_1",
        status: "DRAFT",
        variants: [
          {
            sku: "SKU-1",
            name: "Gold",
            priceINR: -100,
            stockQty: -5,
          },
        ],
      });
      expect(badProduct.success).toBe(false);

      expect(() =>
        bannerPayloadSchema.parse({
          placement: "HERO",
          title: "Hero",
          desktopImageUrl: "javascript:alert(1)",
        })
      ).toThrow(/HTTPS|Invalid image URL/i);

      const badCategory = categoryPayloadSchema.safeParse({
        name: "Rings",
        slug: "Invalid Slug",
      });
      expect(badCategory.success).toBe(false);
    });
  });
});
