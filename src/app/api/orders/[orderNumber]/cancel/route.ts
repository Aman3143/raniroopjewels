import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/guards";
import { cancelCustomerOrder } from "@/lib/orders/service";
import { handleApiError } from "@/lib/errors";

interface RouteParams {
  params: Promise<{ orderNumber: string }>;
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { user } = await requireAuth();
    const { orderNumber } = await params;
    let body: unknown = {};
    try {
      body = await request.json();
    } catch {
      // Optional body
    }
    const order = await cancelCustomerOrder({
      userId: user.id,
      orderNumber,
      input: body,
    });
    return NextResponse.json({ order }, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}
