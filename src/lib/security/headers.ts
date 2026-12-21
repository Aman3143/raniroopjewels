export interface SecurityHeaderEntry {
  key: string;
  value: string;
}

function parseSiteUrl(override?: string | null): URL {
  const raw = (override ?? process.env.APP_URL ?? "").trim();
  if (raw) {
    try {
      const parsed = new URL(raw);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return new URL(parsed.origin);
      }
    } catch {
      // Fallback to localhost
    }
  }
  return new URL("http://localhost:3000");
}

/**
 * Builds production-grade HTTP security headers.
 * - Enables HSTS ONLY when running in production over HTTPS (never on localhost).
 * - Preserves Next.js hydration, self-hosted Google Fonts, S3/CloudFront/Cloudinary
 *   imagery, and Razorpay Checkout modal frames/APIs.
 */
export function buildSecurityHeaders(options?: {
  isProduction?: boolean;
  appUrl?: string | null;
}): SecurityHeaderEntry[] {
  const isProd = options?.isProduction ?? process.env.NODE_ENV === "production";
  const siteUrl = parseSiteUrl(options?.appUrl);
  const isHttpsProd =
    isProd &&
    siteUrl.protocol === "https:" &&
    siteUrl.hostname !== "localhost" &&
    siteUrl.hostname !== "127.0.0.1";

  const cspDirectives = [
    "default-src 'self'",
    // Next.js App Router requires 'unsafe-inline' for hydration scripts unless per-request nonces are wired.
    // 'unsafe-eval' is strictly excluded in production.
    `script-src 'self' 'unsafe-inline'${isProd ? "" : " 'unsafe-eval'"} https://checkout.razorpay.com`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://res.cloudinary.com https://*.s3.amazonaws.com https://*.s3.ap-south-1.amazonaws.com https://*.cloudfront.net https://*.r2.dev",
    "font-src 'self' data:",
    "connect-src 'self' https://api.razorpay.com https://lumberjack.razorpay.com",
    "frame-src 'self' https://api.razorpay.com https://checkout.razorpay.com",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ];

  const headers: SecurityHeaderEntry[] = [
    {
      key: "Content-Security-Policy",
      value: cspDirectives.join("; "),
    },
    {
      key: "X-Content-Type-Options",
      value: "nosniff",
    },
    {
      key: "X-Frame-Options",
      value: "DENY",
    },
    {
      key: "Referrer-Policy",
      value: "strict-origin-when-cross-origin",
    },
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
    },
  ];

  if (isHttpsProd) {
    headers.push({
      key: "Strict-Transport-Security",
      value: "max-age=31536000; includeSubDomains",
    });
  }

  return headers;
}
