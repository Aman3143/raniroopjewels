import { NextRequest, NextResponse } from "next/server";
import { verifyAndConfirmRazorpayPayment } from "@/lib/orders/service";
import { assertRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { handleApiError } from "@/lib/errors";

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request.headers);
    assertRateLimit({
      key: `rzp-verify:${ip}`,
      maxRequests: 20,
      windowMs: 60_000,
    });

    const body = await request.json();
    const result = await verifyAndConfirmRazorpayPayment(body);
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}
