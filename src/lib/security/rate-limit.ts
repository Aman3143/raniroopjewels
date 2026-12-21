import crypto from "crypto";
import { AppError } from "@/lib/errors";

interface RateLimitBucket {
  timestamps: number[];
}

const buckets = new Map<string, RateLimitBucket>();

/**
 * Lightweight sliding-window server-side rate limiter for sensitive payment,
 * checkout, enquiry, and authentication endpoints.
 *
 * NOTE: Process-local in-memory store — effective for single-instance EC2/Node
 * deployments. For multi-instance / clustered deployments, swap the backing
 * store to Redis or a dedicated PostgreSQL rate-limit table.
 */
export function assertRateLimit(params: {
  key: string;
  maxRequests: number;
  windowMs: number;
}) {
  const now = Date.now();
  const cutoff = now - params.windowMs;
  const bucket = buckets.get(params.key) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);

  if (bucket.timestamps.length >= params.maxRequests) {
    const oldest = bucket.timestamps[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + params.windowMs - now) / 1000)
    );
    throw new AppError(
      "Too many requests. Please wait a moment and try again.",
      429,
      "RATE_LIMITED",
      { retryAfterSeconds },
      { "Retry-After": String(retryAfterSeconds) }
    );
  }

  bucket.timestamps.push(now);
  buckets.set(params.key, bucket);
}

/**
 * Hashes an email/identifier for rate-limit keys so raw PII is never kept
 * in memory maps or logs.
 */
export function hashRateLimitIdentifier(value: string): string {
  return crypto
    .createHash("sha256")
    .update(value.trim().toLowerCase())
    .digest("hex")
    .slice(0, 24);
}

export function clearRateLimitBucketsForTests(): void {
  buckets.clear();
}

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim() || "unknown";
  }
  return headers.get("x-real-ip")?.trim() || "local";
}
