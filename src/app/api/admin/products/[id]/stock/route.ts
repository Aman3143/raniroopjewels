import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guards";
import { adjustInventoryByAdmin } from "@/lib/inventory/service";
import { adminStockAdjustSchema } from "@/lib/validation/admin-product";
import { handleApiError } from "@/lib/errors";

export async function POST(request: NextRequest) {
  try {
    const { user } = await requireAdmin();
    const body = await request.json();
    const data = adminStockAdjustSchema.parse(body);

    const updated = await adjustInventoryByAdmin({
      variantId: data.variantId,
      changeQty: data.changeQty,
      adminUserId: user.id,
      referenceId: data.referenceId ?? "ADMIN_DASHBOARD",
    });

    return NextResponse.json({ variant: updated }, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}
