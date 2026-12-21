import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guards";
import { handleApiError } from "@/lib/errors";
import { listAdminOrders } from "@/lib/orders/service";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") ?? undefined;
    const q = searchParams.get("q") ?? undefined;

    const orders = await listAdminOrders({ status, q });
    return NextResponse.json({ orders });
  } catch (error) {
    return handleApiError(error);
  }
}
