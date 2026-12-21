import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/guards";
import {
  getCartSummary,
  getGuestCartTokenFromCookies,
} from "@/lib/cart/service";
import { cartQueryOptionsSchema } from "@/lib/validation/catalog";
import { handleApiError } from "@/lib/errors";

export async function POST(request: NextRequest) {
  try {
    const session = await getCurrentSession();
    const identity = session
      ? { userId: session.user.id }
      : { guestRawToken: await getGuestCartTokenFromCookies() };

    let rawOpts: Record<string, string | undefined> = {};
    try {
      const body = await request.json();
      if (body && typeof body === "object") {
        rawOpts = {
          coupon: typeof body.coupon === "string" ? body.coupon : undefined,
          giftWrap: body.giftWrap === true ? "true" : "false",
        };
      }
    } catch {
      // Optional JSON body
    }

    const opts = cartQueryOptionsSchema.parse(rawOpts);
    const cart = await getCartSummary(identity, opts);
    const valid = cart.items.length > 0 && cart.stockIssues.length === 0;

    return NextResponse.json(
      {
        valid,
        cart,
        issues: cart.stockIssues,
      },
      { status: valid ? 200 : 409 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
