import { describe, it, expect, beforeEach } from "vitest";
import { buildSecurityHeaders } from "@/lib/security/headers";
import { validateMutationOrigin } from "@/lib/security/origin";
import {
  assertRateLimit,
  clearRateLimitBucketsForTests,
  hashRateLimitIdentifier,
} from "@/lib/security/rate-limit";
import { AppError, handleApiError } from "@/lib/errors";
import { requireAdmin } from "@/lib/auth/guards";
import { generateSessionToken, hashToken } from "@/lib/auth/session";

describe("Phase 7.3 — Security Hardening (Headers, CSP, Origin/CSRF, Rate Limiting, Sessions)", () => {
  beforeEach(() => {
    clearRateLimitBucketsForTests();
  });

  it("1. Builds CSP and security headers, omits HSTS on localhost, and enables HSTS only for HTTPS production", () => {
    const devHeaders = buildSecurityHeaders({
      isProduction: false,
      appUrl: "http://localhost:3000",
    });
    const devMap = Object.fromEntries(devHeaders.map((h) => [h.key, h.value]));

    expect(devMap["X-Content-Type-Options"]).toBe("nosniff");
    expect(devMap["X-Frame-Options"]).toBe("DENY");
    expect(devMap["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
    expect(devMap["Permissions-Policy"]).toContain("camera=()");
    expect(devMap["Content-Security-Policy"]).toContain("frame-ancestors 'none'");
    expect(devMap["Content-Security-Policy"]).toContain("object-src 'none'");
    expect(devMap["Strict-Transport-Security"]).toBeUndefined();

    // Production on localhost must STILL omit HSTS
    const localProdHeaders = buildSecurityHeaders({
      isProduction: true,
      appUrl: "http://localhost:3000",
    });
    expect(
      localProdHeaders.find((h) => h.key === "Strict-Transport-Security")
    ).toBeUndefined();

    // Production over HTTPS enables HSTS and excludes 'unsafe-eval'
    const httpsProdHeaders = buildSecurityHeaders({
      isProduction: true,
      appUrl: "https://raniroop.in",
    });
    const prodMap = Object.fromEntries(
      httpsProdHeaders.map((h) => [h.key, h.value])
    );
    expect(prodMap["Strict-Transport-Security"]).toContain("max-age=31536000");
    expect(prodMap["Content-Security-Policy"]).not.toContain("'unsafe-eval'");
    expect(prodMap["Content-Security-Policy"]).toContain(
      "https://checkout.razorpay.com"
    );
  });

  it("2. Enforces Origin/CSRF checks on mutating APIs while exempting signed webhooks", () => {
    // GET is always allowed
    expect(
      validateMutationOrigin({
        method: "GET",
        pathname: "/api/products",
        originHeader: "https://evil.example",
        refererHeader: null,
        secFetchSiteHeader: "cross-site",
        hostHeader: "raniroop.in",
        appUrl: "https://raniroop.in",
      }).allowed
    ).toBe(true);

    // Same-origin POST is allowed
    expect(
      validateMutationOrigin({
        method: "POST",
        pathname: "/api/checkout/orders",
        originHeader: "https://raniroop.in",
        refererHeader: null,
        secFetchSiteHeader: "same-origin",
        hostHeader: "raniroop.in",
        appUrl: "https://raniroop.in",
      }).allowed
    ).toBe(true);

    // Cross-origin POST is rejected
    expect(
      validateMutationOrigin({
        method: "POST",
        pathname: "/api/checkout/orders",
        originHeader: "https://attacker.example",
        refererHeader: null,
        secFetchSiteHeader: "cross-site",
        hostHeader: "raniroop.in",
        appUrl: "https://raniroop.in",
      }).allowed
    ).toBe(false);

    // Null origin is rejected
    expect(
      validateMutationOrigin({
        method: "DELETE",
        pathname: "/api/admin/products/123",
        originHeader: "null",
        refererHeader: null,
        secFetchSiteHeader: null,
        hostHeader: "raniroop.in",
        appUrl: "https://raniroop.in",
      }).allowed
    ).toBe(false);

    // Cross-origin Referer fallback rejected
    expect(
      validateMutationOrigin({
        method: "PATCH",
        pathname: "/api/account/profile",
        originHeader: null,
        refererHeader: "https://attacker.example/phish",
        secFetchSiteHeader: null,
        hostHeader: "raniroop.in",
        appUrl: "https://raniroop.in",
      }).allowed
    ).toBe(false);

    // Cross-site Sec-Fetch-Site rejected when Origin/Referer omitted
    expect(
      validateMutationOrigin({
        method: "POST",
        pathname: "/api/auth/login",
        originHeader: null,
        refererHeader: null,
        secFetchSiteHeader: "cross-site",
        hostHeader: "raniroop.in",
        appUrl: "https://raniroop.in",
      }).allowed
    ).toBe(false);

    // Razorpay signed webhook endpoint is exempt from browser Origin check
    expect(
      validateMutationOrigin({
        method: "POST",
        pathname: "/api/webhooks/razorpay",
        originHeader: "https://api.razorpay.com",
        refererHeader: null,
        secFetchSiteHeader: "cross-site",
        hostHeader: "raniroop.in",
        appUrl: "https://raniroop.in",
      }).allowed
    ).toBe(true);

    // Non-Razorpay webhook path is NOT exempt and must be blocked on cross-origin
    expect(
      validateMutationOrigin({
        method: "POST",
        pathname: "/api/webhooks/other-provider",
        originHeader: "https://attacker.example",
        refererHeader: null,
        secFetchSiteHeader: "cross-site",
        hostHeader: "raniroop.in",
        appUrl: "https://raniroop.in",
      }).allowed
    ).toBe(false);

    // Spoofed X-Forwarded-Host header MUST NOT bypass Origin validation
    expect(
      validateMutationOrigin({
        method: "POST",
        pathname: "/api/admin/products",
        originHeader: "https://evil.example",
        refererHeader: null,
        secFetchSiteHeader: "cross-site",
        hostHeader: "raniroop.in",
        forwardedHostHeader: "evil.example",
        appUrl: "https://raniroop.in",
        isProduction: true,
      }).allowed
    ).toBe(false);

    // Missing Origin + Referer with non-browser call (no cross-site Sec-Fetch-Site) allowed
    expect(
      validateMutationOrigin({
        method: "POST",
        pathname: "/api/auth/login",
        originHeader: null,
        refererHeader: null,
        secFetchSiteHeader: null,
        hostHeader: "raniroop.in",
        appUrl: "https://raniroop.in",
      }).allowed
    ).toBe(true);
  });

  it("3. Enforces rate limits with HTTP 429 and Retry-After header without storing raw PII", async () => {
    const emailHash1 = hashRateLimitIdentifier("Shopper@Example.com");
    const emailHash2 = hashRateLimitIdentifier("  shopper@example.com ");
    expect(emailHash1).toBe(emailHash2);
    expect(emailHash1).not.toContain("shopper");

    const key = `test:login:${emailHash1}`;
    assertRateLimit({ key, maxRequests: 2, windowMs: 60_000 });
    assertRateLimit({ key, maxRequests: 2, windowMs: 60_000 });

    let caught: unknown;
    try {
      assertRateLimit({ key, maxRequests: 2, windowMs: 60_000 });
    } catch (err) {
      caught = err;
    }

    expect(caught).toBeInstanceOf(AppError);
    const response = handleApiError(caught);
    expect(response.status).toBe(429);
    const retryAfter = Number(response.headers.get("Retry-After"));
    expect(retryAfter).toBeGreaterThanOrEqual(1);
    expect(retryAfter).toBeLessThanOrEqual(60);
  });

  it("4. Preserves opaque hashed session tokens and blocks unauthenticated Admin API access", async () => {
    const raw = generateSessionToken();
    const hashed = hashToken(raw);
    expect(raw.length).toBeGreaterThanOrEqual(32);
    expect(hashed).toHaveLength(64);
    expect(hashed).not.toBe(raw);

    await expect(requireAdmin(null)).rejects.toThrow(/Authentication required/i);
  });
});
