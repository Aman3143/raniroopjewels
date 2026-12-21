import { NextRequest, NextResponse } from "next/server";
import { registerCustomer } from "@/lib/auth/service";
import { setSessionCookie } from "@/lib/auth/session";
import {
  clearGuestCartCookie,
  getGuestCartTokenFromCookies,
  mergeGuestCartIntoUserCart,
} from "@/lib/cart/service";
import { handleApiError } from "@/lib/errors";
import { assertRateLimit, getClientIp } from "@/lib/security/rate-limit";

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request.headers);
    assertRateLimit({
      key: `auth:register:ip:${ip}`,
      maxRequests: 8,
      windowMs: 15 * 60_000,
    });

    const body = await request.json();
    const { user, rawToken, expiresAt } = await registerCustomer(body, {
      userAgent: request.headers.get("user-agent"),
      ipAddress:
        request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
    });

    const guestToken = await getGuestCartTokenFromCookies();
    if (guestToken) {
      await mergeGuestCartIntoUserCart(user.id, guestToken);
      await clearGuestCartCookie();
    }

    await setSessionCookie(rawToken, expiresAt);

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
