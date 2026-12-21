const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function parseOriginUrl(override?: string | null): URL {
  const raw = (override ?? process.env.APP_URL ?? "").trim();
  if (raw) {
    try {
      const parsed = new URL(raw);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return new URL(parsed.origin);
      }
    } catch {
      // Fallback below
    }
  }
  return new URL("http://localhost:3000");
}

/**
 * Exact server-to-server webhook paths verified by raw-body HMAC-SHA256
 * signatures rather than browser Origin headers.
 * Restricted strictly to exact paths (NOT a wildcard prefix) so any future
 * webhook endpoint is protected by default until explicitly reviewed.
 */
const EXACT_WEBHOOK_EXEMPT_PATHS = new Set(["/api/webhooks/razorpay"]);

export interface OriginCheckResult {
  allowed: boolean;
  reason?: string;
}

export function isWebhookExemptPath(pathname: string): boolean {
  const normalized =
    pathname.length > 1 && pathname.endsWith("/")
      ? pathname.slice(0, -1)
      : pathname;
  return EXACT_WEBHOOK_EXEMPT_PATHS.has(normalized);
}

/**
 * Builds the strict set of trusted origins from server-controlled `APP_URL`.
 * NEVER trusts client-supplied `X-Forwarded-Host` (preventing proxy-header
 * spoofing bypasses). Only permits `Host` when it matches `APP_URL` or is a
 * local loopback host in non-production environments.
 */
export function getAllowedOrigins(params?: {
  appUrl?: string | null;
  hostHeader?: string | null;
  isProduction?: boolean;
}): Set<string> {
  const allowed = new Set<string>();
  const siteUrl = parseOriginUrl(params?.appUrl);
  allowed.add(siteUrl.origin);

  const isProd = params?.isProduction ?? process.env.NODE_ENV === "production";
  const host = params?.hostHeader?.split(",")[0]?.trim();

  if (host && /^[a-zA-Z0-9.-]+(?::\d{1,5})?$/.test(host)) {
    const isLocalLoopback =
      host === "localhost" ||
      host.startsWith("localhost:") ||
      host === "127.0.0.1" ||
      host.startsWith("127.0.0.1:");

    if (host.toLowerCase() === siteUrl.host.toLowerCase()) {
      allowed.add(`${siteUrl.protocol}//${host}`);
    } else if (!isProd && isLocalLoopback) {
      allowed.add(`http://${host}`);
      allowed.add(`https://${host}`);
    }
  }

  return allowed;
}

/**
 * Validates Origin / Referer / Sec-Fetch-Site on state-changing API requests
 * to defend against cross-site request forgery (CSRF).
 */
export function validateMutationOrigin(params: {
  method: string;
  pathname: string;
  originHeader: string | null;
  refererHeader: string | null;
  secFetchSiteHeader: string | null;
  hostHeader: string | null;
  forwardedHostHeader?: string | null;
  appUrl?: string | null;
  isProduction?: boolean;
}): OriginCheckResult {
  const method = params.method.toUpperCase();
  if (!MUTATING_METHODS.has(method)) {
    return { allowed: true };
  }

  if (isWebhookExemptPath(params.pathname)) {
    return { allowed: true };
  }

  // Note: forwardedHostHeader is intentionally ignored to prevent untrusted
  // client-supplied X-Forwarded-Host spoofing from bypassing Origin checks.
  const allowedOrigins = getAllowedOrigins({
    appUrl: params.appUrl,
    hostHeader: params.hostHeader,
    isProduction: params.isProduction,
  });

  // 1. Explicit Origin header (sent by all modern browsers on mutating requests)
  if (params.originHeader) {
    const trimmed = params.originHeader.trim();
    if (trimmed === "null") {
      return { allowed: false, reason: "Null origin is not permitted." };
    }
    try {
      const parsedOrigin = new URL(trimmed).origin;
      if (!allowedOrigins.has(parsedOrigin)) {
        return { allowed: false, reason: "Cross-origin request blocked." };
      }
      return { allowed: true };
    } catch {
      return { allowed: false, reason: "Malformed Origin header." };
    }
  }

  // 2. Fallback to Referer when Origin is omitted
  if (params.refererHeader) {
    try {
      const parsedRefererOrigin = new URL(params.refererHeader.trim()).origin;
      if (!allowedOrigins.has(parsedRefererOrigin)) {
        return { allowed: false, reason: "Cross-origin Referer blocked." };
      }
      return { allowed: true };
    } catch {
      return { allowed: false, reason: "Malformed Referer header." };
    }
  }

  // 3. Block explicit cross-site browser requests lacking Origin/Referer
  if (params.secFetchSiteHeader?.toLowerCase() === "cross-site") {
    return { allowed: false, reason: "Cross-site request blocked." };
  }

  // 4. Legitimate non-browser / server-to-server / same-origin calls without Origin
  return { allowed: true };
}
