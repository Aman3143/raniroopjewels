import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { trackPublicOrder } from "@/lib/enquiries/service";
import { assertRateLimit, getClientIp } from "@/lib/security/rate-limit";

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request.headers);
    assertRateLimit({
      key: `track-order:${ip}`,
      maxRequests: 20,
      windowMs: 60_000,
    });

    const body = await request.json();
    const tracking = await trackPublicOrder(body);
    return NextResponse.json({ tracking }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
