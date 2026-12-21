import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/guards";
import {
  addToUserWishlist,
  getUserWishlist,
} from "@/lib/wishlist/service";
import { wishlistAddSchema } from "@/lib/validation/catalog";
import { handleApiError } from "@/lib/errors";

export async function GET() {
  try {
    const { user } = await requireAuth();
    const items = await getUserWishlist(user.id);
    return NextResponse.json({ items }, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { user } = await requireAuth();
    const body = await request.json();
    const { productId } = wishlistAddSchema.parse(body);
    const items = await addToUserWishlist(user.id, productId);
    return NextResponse.json({ items }, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}
