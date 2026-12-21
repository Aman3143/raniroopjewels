import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/guards";
import {
  getGuestCartTokenFromCookies,
  removeCartItemById,
  updateCartItemQuantity,
  type CartIdentity,
} from "@/lib/cart/service";
import { updateCartItemSchema } from "@/lib/validation/catalog";
import { handleApiError } from "@/lib/errors";

interface RouteParams {
  params: Promise<{ itemId: string }>;
}

async function resolveCartIdentity(): Promise<CartIdentity> {
  const session = await getCurrentSession();
  if (session) return { userId: session.user.id };
  const guestRawToken = await getGuestCartTokenFromCookies();
  return { guestRawToken };
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const identity = await resolveCartIdentity();
    const { itemId } = await params;
    const body = await request.json();
    const { quantity } = updateCartItemSchema.parse(body);
    const cart = await updateCartItemQuantity(identity, itemId, quantity);
    return NextResponse.json({ cart }, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const identity = await resolveCartIdentity();
    const { itemId } = await params;
    const cart = await removeCartItemById(identity, itemId);
    return NextResponse.json({ cart }, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}
