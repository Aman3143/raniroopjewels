import { NextRequest, NextResponse } from "next/server";
import { verifyRazorpayWebhookSignature } from "@/lib/payments/razorpay";
import {
  processVerifiedPaymentCapture,
  processWebhookPaymentFailed,
  processWebhookRefundEvent,
} from "@/lib/orders/service";
import { AppError, handleApiError } from "@/lib/errors";

/**
 * Razorpay Webhook Endpoint.
 * Security contract:
 * 1. Read raw body text BEFORE JSON parsing.
 * 2. Verify x-razorpay-signature via HMAC-SHA256 + timingSafeEqual BEFORE any DB write.
 * 3. Deduplicate inside PostgreSQL transaction via INSERT ... ON CONFLICT DO NOTHING.
 */
export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const signatureHeader = request.headers.get("x-razorpay-signature");

    const valid = verifyRazorpayWebhookSignature({
      rawBody,
      signatureHeader,
    });

    if (!valid) {
      throw new AppError(
        "Invalid Razorpay webhook signature.",
        401,
        "INVALID_WEBHOOK_SIGNATURE"
      );
    }

    const payload = JSON.parse(rawBody) as {
      event?: string;
      payload?: {
        payment?: {
          entity?: {
            id?: string;
            order_id?: string;
            method?: string;
            error_description?: string;
          };
        };
        refund?: {
          entity?: {
            id?: string;
            payment_id?: string;
          };
        };
      };
    };

    const eventType = payload.event ?? "unknown";
    const eventId =
      request.headers.get("x-razorpay-event-id")?.trim() ||
      `${eventType}:${payload.payload?.payment?.entity?.id ?? payload.payload?.refund?.entity?.id ?? Date.now()}`;

    const webhookEvent = {
      eventId,
      eventType,
      payload: payload as unknown as Record<string, unknown>,
    };

    if (eventType === "payment.captured" || eventType === "order.paid") {
      const entity = payload.payload?.payment?.entity;
      if (!entity?.order_id || !entity?.id) {
        return NextResponse.json({ ignored: true, reason: "missing_ids" }, { status: 200 });
      }
      const result = await processVerifiedPaymentCapture({
        providerOrderId: entity.order_id,
        providerPaymentId: entity.id,
        method: entity.method ?? null,
        webhookEvent,
      });
      return NextResponse.json({ received: true, ...result }, { status: 200 });
    }

    if (eventType === "payment.failed") {
      const entity = payload.payload?.payment?.entity;
      if (!entity?.order_id) {
        return NextResponse.json({ ignored: true, reason: "missing_order_id" }, { status: 200 });
      }
      const result = await processWebhookPaymentFailed({
        providerOrderId: entity.order_id,
        providerPaymentId: entity.id ?? null,
        reason: entity.error_description ?? null,
        webhookEvent,
      });
      return NextResponse.json({ received: true, ...result }, { status: 200 });
    }

    if (eventType === "refund.processed" || eventType === "refund.failed") {
      const entity = payload.payload?.refund?.entity;
      if (!entity?.id || !entity?.payment_id) {
        return NextResponse.json({ ignored: true, reason: "missing_refund_ids" }, { status: 200 });
      }
      const result = await processWebhookRefundEvent({
        providerPaymentId: entity.payment_id,
        providerRefundId: entity.id,
        succeeded: eventType === "refund.processed",
        webhookEvent,
      });
      return NextResponse.json({ received: true, ...result }, { status: 200 });
    }

    return NextResponse.json({ received: true, ignored: true, eventType }, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}
