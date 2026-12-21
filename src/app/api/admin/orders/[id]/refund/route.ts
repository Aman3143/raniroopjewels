import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guards";
import { handleApiError } from "@/lib/errors";
import { initiateAdminRefund } from "@/lib/orders/service";
import { assertRateLimit } from "@/lib/security/rate-limit";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const { user: admin } = await requireAdmin();
    assertRateLimit({
      key: `admin-refund:${admin.id}`,
      maxRequests: 20,
      windowMs: 60_000,
    });

    const { id } = await context.params;
    const body = await request.json();

    const result = await initiateAdminRefund({
      orderId: id,
      adminUserId: admin.id,
      input: body,
    });

    return NextResponse.json(result, { status: result.duplicate ? 200 : 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
