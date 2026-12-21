import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guards";
import {
  archiveAdminProduct,
  getAdminProductById,
  updateAdminProduct,
} from "@/lib/admin/products-service";
import { handleApiError } from "@/lib/errors";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    await requireAdmin();
    const { id } = await params;
    const data = await getAdminProductById(id);
    return NextResponse.json(data, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const { user } = await requireAdmin();
    const { id } = await params;
    const body = await request.json();
    const product = await updateAdminProduct(id, body, user.id);
    return NextResponse.json({ product }, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    await requireAdmin();
    const { id } = await params;
    // Never hard-delete products — archive safely to protect historical orders & inventory audit trails
    const product = await archiveAdminProduct(id);
    return NextResponse.json({ product, archived: true }, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}
