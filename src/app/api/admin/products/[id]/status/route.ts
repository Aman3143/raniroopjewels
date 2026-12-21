import { NextRequest, NextResponse } from "next/server";
import { ProductStatus } from "@prisma/client";
import { requireAdmin } from "@/lib/auth/guards";
import { updateAdminProductStatus } from "@/lib/admin/products-service";
import { adminStatusQuickPatchSchema } from "@/lib/validation/admin-product";
import { handleApiError } from "@/lib/errors";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    await requireAdmin();
    const { id } = await params;
    const body = await request.json();
    const { status } = adminStatusQuickPatchSchema.parse(body);
    const product = await updateAdminProductStatus(id, status as ProductStatus);
    return NextResponse.json({ product }, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}
