import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/guards";
import { getCustomerOrderDetail } from "@/lib/orders/service";
import { handleApiError } from "@/lib/errors";

interface RouteParams {
  params: Promise<{ orderNumber: string }>;
}

export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { user } = await requireAuth();
    const { orderNumber } = await params;
    const order = await getCustomerOrderDetail(user.id, orderNumber);
    return NextResponse.json({ order }, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}
