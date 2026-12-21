import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/guards";
import {
  addCartItem,
  clearCartByIdentity,
  getCartSummary,
  getGuestCartTokenFromCookies,
  setGuestCartCookie,
  updateCartNote,
  type CartIdentity,
} from "@/lib/cart/service";
import {
  addCartItemSchema,
  cartQueryOptionsSchema,
  updateCartMetaSchema,
} from "@/lib/validation/catalog";
import { handleApiError } from "@/lib/errors";

async function resolveCartIdentity(): Promise<CartIdentity> {
  const session = await getCurrentSession();
  if (session) {
    return { userId: session.user.id };
  }
  const guestRawToken = await getGuestCartTokenFromCookies();
  return { guestRawToken };
}

export async function GET(request: NextRequest) {
  try {
    const identity = await resolveCartIdentity();
    const sp = request.nextUrl.searchParams;
    const opts = cartQueryOptionsSchema.parse({
      coupon: sp.get("coupon") ?? undefined,
      giftWrap: sp.get("giftWrap") ?? undefined,
    });
    const cart = await getCartSummary(identity, opts);
    return NextResponse.json({ cart }, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const identity = await resolveCartIdentity();
    const body = await request.json();
    const data = addCartItemSchema.parse(body);

    const { summary, newGuestToken } = await addCartItem(identity, data);
    if (newGuestToken) {
      await setGuestCartCookie(newGuestToken);
    }

    return NextResponse.json({ cart: summary }, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const identity = await resolveCartIdentity();
    const body = await request.json();
    const data = updateCartMetaSchema.parse(body);
    const cart = await updateCartNote(identity, data.giftNote ?? null);
    return NextResponse.json({ cart }, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE() {
  try {
    const identity = await resolveCartIdentity();
    const cart = await clearCartByIdentity(identity);
    return NextResponse.json({ cart }, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}
