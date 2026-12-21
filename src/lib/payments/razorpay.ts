import crypto from "crypto";
import { AppError } from "@/lib/errors";

export interface RazorpayConfig {
  keyId: string;
  keySecret: string;
  webhookSecret: string | null;
  mode: "TEST" | "LIVE";
}

/**
 * Loads Razorpay configuration strictly from server-side environment variables.
 * Enforces TEST MODE guard: rejects any `rzp_live_` key unless RAZORPAY_ALLOW_LIVE="true".
 */
export function getRazorpayConfig(): RazorpayConfig | null {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim() || null;

  if (!keyId || !keySecret) return null;

  const isLiveKey = keyId.startsWith("rzp_live_");
  const allowLive = process.env.RAZORPAY_ALLOW_LIVE === "true";

  if (isLiveKey && !allowLive) {
    throw new AppError(
      "Razorpay LIVE keys are blocked by safety guard. Use TEST keys (rzp_test_*) during development.",
      403,
      "RAZORPAY_LIVE_MODE_BLOCKED"
    );
  }

  return {
    keyId,
    keySecret,
    webhookSecret,
    mode: isLiveKey ? "LIVE" : "TEST",
  };
}

export function isRazorpayTestConfigured(): boolean {
  const cfg = getRazorpayConfig();
  return cfg !== null && cfg.mode === "TEST";
}

function timingSafeHexEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Verifies Razorpay Checkout callback signature:
 * HMAC_SHA256(razorpayOrderId + "|" + razorpayPaymentId, keySecret)
 */
export function verifyRazorpayCheckoutSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  signature: string;
  secretOverride?: string;
}): boolean {
  const secret =
    params.secretOverride ?? getRazorpayConfig()?.keySecret ?? null;
  if (!secret || !params.signature) return false;

  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${params.razorpayOrderId}|${params.razorpayPaymentId}`)
    .digest("hex");

  return timingSafeHexEqual(expected, params.signature);
}

/**
 * Verifies Razorpay Webhook signature against the RAW request body
 * BEFORE any JSON parsing or database mutation.
 */
export function verifyRazorpayWebhookSignature(params: {
  rawBody: string;
  signatureHeader: string | null;
  webhookSecretOverride?: string;
}): boolean {
  const secret =
    params.webhookSecretOverride ??
    process.env.RAZORPAY_WEBHOOK_SECRET?.trim() ??
    null;
  if (!secret || !params.signatureHeader) return false;

  const expected = crypto
    .createHmac("sha256", secret)
    .update(params.rawBody)
    .digest("hex");

  return timingSafeHexEqual(expected, params.signatureHeader);
}

/**
 * Creates a Razorpay Test Order via HTTPS Basic Auth REST API.
 * Strictly blocks live-mode keys unless explicitly unlocked.
 */
export async function createRazorpayOrder(params: {
  amountInPaise: bigint;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<{ id: string; amount: number; currency: string; status: string }> {
  const cfg = getRazorpayConfig();
  if (!cfg) {
    throw new AppError(
      "Razorpay TEST credentials (RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET) are not configured in .env.",
      503,
      "RAZORPAY_NOT_CONFIGURED"
    );
  }

  const amountNum = Number(params.amountInPaise);
  if (!Number.isSafeInteger(amountNum) || amountNum <= 0) {
    throw new AppError("Invalid payment amount.", 400, "INVALID_AMOUNT");
  }

  const auth = Buffer.from(`${cfg.keyId}:${cfg.keySecret}`).toString("base64");
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: amountNum,
      currency: "INR",
      receipt: params.receipt,
      notes: params.notes ?? {},
    }),
  });

  if (!res.ok) {
    console.error("[RAZORPAY_CREATE_ORDER_ERROR]", res.status);
    throw new AppError(
      "Unable to initialize Razorpay payment order.",
      502,
      "RAZORPAY_ORDER_FAILED"
    );
  }

  return (await res.json()) as {
    id: string;
    amount: number;
    currency: string;
    status: string;
  };
}

/**
 * Initiates a Razorpay Test Mode refund via REST API.
 * Hard-blocks LIVE keys unless explicitly authorized.
 */
export async function createRazorpayRefund(params: {
  providerPaymentId: string;
  amountInPaise: bigint;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<{ id: string; status: string; amount: number }> {
  const cfg = getRazorpayConfig();
  if (!cfg) {
    throw new AppError(
      "Razorpay TEST credentials are not configured in .env.",
      503,
      "RAZORPAY_NOT_CONFIGURED"
    );
  }

  const auth = Buffer.from(`${cfg.keyId}:${cfg.keySecret}`).toString("base64");
  const res = await fetch(
    `https://api.razorpay.com/v1/payments/${encodeURIComponent(
      params.providerPaymentId
    )}/refund`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: Number(params.amountInPaise),
        receipt: params.receipt,
        notes: params.notes ?? {},
      }),
    }
  );

  if (!res.ok) {
    console.error("[RAZORPAY_REFUND_ERROR]", res.status);
    throw new AppError(
      "Razorpay refund request failed.",
      502,
      "RAZORPAY_REFUND_FAILED"
    );
  }

  return (await res.json()) as { id: string; status: string; amount: number };
}
