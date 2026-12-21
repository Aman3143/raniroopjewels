import { describe, expect, it } from "vitest";
import {
  formatPaiseToINR,
  parsePaise,
  serializeOptionalPaise,
  serializePaise,
  toJsonSafe,
} from "@/lib/money";
import {
  addressSchema,
  loginSchema,
  registerSchema,
} from "@/lib/validation/auth";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { generateSessionToken, hashToken } from "@/lib/auth/session";
import { assertPasswordResetConfigured } from "@/lib/auth/service";
import { AppError } from "@/lib/errors";

describe("BigInt Monetary Safety & INR Formatting", () => {
  it("handles amounts far exceeding 32-bit Int and Number.MAX_SAFE_INTEGER without overflow", () => {
    const bulkTotal = 999999999999999999n; // ~₹9.99 quadrillion paise
    expect(serializePaise(bulkTotal)).toBe("999999999999999999");
    expect(parsePaise("999999999999999999")).toBe(bulkTotal);
    expect(serializeOptionalPaise(null)).toBeNull();
  });

  it("formats Indian Rupee grouping accurately from BigInt paise", () => {
    expect(formatPaiseToINR(59900n)).toBe("₹599");
    expect(formatPaiseToINR(59950n)).toBe("₹599.50");
    expect(formatPaiseToINR(12500000n)).toBe("₹1,25,000");
    expect(formatPaiseToINR(1000000000n)).toBe("₹1,00,00,000");
  });

  it("rejects negative monetary inputs", () => {
    expect(() => parsePaise(-1n)).toThrow();
    expect(() => parsePaise(-100)).toThrow();
    expect(() => parsePaise("-500")).toThrow();
  });

  it("recursively converts nested BigInt fields for safe JSON.stringify", () => {
    const payload = {
      orderNumber: "ORD-2026-0001",
      totalInPaise: 250000000000n,
      items: [{ unitPriceInPaise: 59900n }],
    };
    const json = JSON.stringify(toJsonSafe(payload));
    expect(json).toContain('"250000000000"');
    expect(json).toContain('"59900"');
  });
});

describe("Input Validation & Privilege-Escalation Prevention", () => {
  it("rejects client-supplied role field on registration (.strict())", () => {
    const result = registerSchema.safeParse({
      name: "Test Customer",
      email: "test@example.com",
      password: "Password@123",
      role: "ADMIN",
    });
    expect(result.success).toBe(false);
  });

  it("normalizes email and accepts valid Indian mobile number", () => {
    const result = registerSchema.parse({
      name: "  Aanya Sharma ",
      email: "  AANYA@Example.COM ",
      phone: "9876543210",
      password: "Password@123",
    });
    expect(result.name).toBe("Aanya Sharma");
    expect(result.email).toBe("aanya@example.com");
  });

  it("validates Indian 6-digit PIN codes on addresses", () => {
    expect(
      addressSchema.safeParse({
        fullName: "Riya Patel",
        phone: "9876543210",
        line1: "14 Linking Road",
        city: "Mumbai",
        state: "Maharashtra",
        pincode: "400050",
      }).success
    ).toBe(true);

    expect(
      addressSchema.safeParse({
        fullName: "Riya Patel",
        phone: "9876543210",
        line1: "14 Linking Road",
        city: "Mumbai",
        state: "Maharashtra",
        pincode: "012345",
      }).success
    ).toBe(false);
  });

  it("requires valid login credentials format", () => {
    expect(
      loginSchema.safeParse({ email: "invalid-email", password: "abc" }).success
    ).toBe(false);
  });
});

describe("Password Hashing, Session Tokens & Disabled Password Reset", () => {
  it("hashes passwords with bcrypt (never plaintext) and verifies accurately", async () => {
    const plain = "RaniRoop#2026";
    const hashed = await hashPassword(plain);
    expect(hashed).not.toBe(plain);
    expect(hashed.startsWith("$2")).toBe(true);
    expect(await verifyPassword(plain, hashed)).toBe(true);
    expect(await verifyPassword("WrongPassword1", hashed)).toBe(false);
  });

  it("generates high-entropy opaque tokens and deterministic SHA-256 hashes", () => {
    const t1 = generateSessionToken();
    const t2 = generateSessionToken();
    expect(t1).not.toBe(t2);
    expect(t1.length).toBeGreaterThanOrEqual(40);
    expect(hashToken(t1)).toHaveLength(64);
    expect(hashToken(t1)).not.toBe(t1);
  });

  it("keeps password reset strictly disabled (503) until email provider is configured", () => {
    expect(() => assertPasswordResetConfigured()).toThrow(AppError);
    try {
      assertPasswordResetConfigured();
    } catch (err) {
      expect(err).toBeInstanceOf(AppError);
      expect((err as AppError).statusCode).toBe(503);
      expect((err as AppError).code).toBe("EMAIL_PROVIDER_NOT_CONFIGURED");
    }
  });
});
