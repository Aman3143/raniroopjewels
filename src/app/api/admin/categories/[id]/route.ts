import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guards";
import { handleApiError } from "@/lib/errors";
import {
  deleteAdminCategory,
  updateAdminCategory,
} from "@/lib/admin/taxonomy";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const body = await request.json();
    const category = await updateAdminCategory(id, body);
    return NextResponse.json({ category }, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const { searchParams } = new URL(request.url);
    const reassignToCategoryId =
      searchParams.get("reassignToCategoryId") ?? undefined;
    const result = await deleteAdminCategory(id, { reassignToCategoryId });
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}
