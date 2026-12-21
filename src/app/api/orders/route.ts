import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/guards";
import { listCustomerOrders } from "@/lib/orders/service";
import { handleApiError } from "@/lib/errors";

export async function GET() {
  try {
    const { user } = await requireAuth();
    const orders = await listCustomerOrders(user.id);
    return NextResponse.json({ orders }, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}
