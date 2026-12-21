import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/guards";
import { getGuestCartTokenFromCookies } from "@/lib/cart/service";
import { createCheckoutOrder } from "@/lib/orders/service";
import { assertRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { handleApiError } from "@/lib/errors";

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request.headers);
    assertRateLimit({
      key: `checkout:${ip}`,
      maxRequests: 15,
      windowMs: 60_000,
    });

    const session = await getCurrentSession();
    const identity = session
      ? { userId: session.user.id }
      : { guestRawToken: await getGuestCartTokenFromCookies() };

    const body = await request.json();
    const result = await createCheckoutOrder({
      identity,
      userEmail: session?.user.email ?? null,
      input: body,
    });

    return NextResponse.json(result, {
      status: result.idempotentReplay ? 200 : 201,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
