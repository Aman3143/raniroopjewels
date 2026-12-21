import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/guards";
import { removeFromUserWishlist } from "@/lib/wishlist/service";
import { handleApiError } from "@/lib/errors";

interface RouteParams {
  params: Promise<{ productId: string }>;
}

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const { user } = await requireAuth();
    const { productId } = await params;
    const items = await removeFromUserWishlist(user.id, productId);
    return NextResponse.json({ items }, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}
