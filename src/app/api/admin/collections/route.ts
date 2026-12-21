import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guards";
import { handleApiError } from "@/lib/errors";
import {
  createAdminCollection,
  listAdminCollections,
} from "@/lib/admin/taxonomy";

export async function GET() {
  try {
    await requireAdmin();
    const collections = await listAdminCollections();
    return NextResponse.json({ collections }, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();
    const body = await request.json();
    const collection = await createAdminCollection(body);
    return NextResponse.json({ collection }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
