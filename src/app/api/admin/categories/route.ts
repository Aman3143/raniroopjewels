import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guards";
import { handleApiError } from "@/lib/errors";
import {
  createAdminCategory,
  listAdminCategories,
} from "@/lib/admin/taxonomy";

export async function GET() {
  try {
    await requireAdmin();
    const categories = await listAdminCategories();
    return NextResponse.json({ categories }, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();
    const body = await request.json();
    const category = await createAdminCategory(body);
    return NextResponse.json({ category }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
