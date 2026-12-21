import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guards";
import {
  createAdminProduct,
  listAdminProducts,
} from "@/lib/admin/products-service";
import { handleApiError } from "@/lib/errors";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const sp = request.nextUrl.searchParams;
    const raw: Record<string, string> = {};
    for (const key of ["q", "categoryId", "status", "stock", "page", "limit"]) {
      const val = sp.get(key);
      if (val !== null && val !== "") raw[key] = val;
    }
    const result = await listAdminProducts(raw);
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { user } = await requireAdmin();
    const body = await request.json();
    const product = await createAdminProduct(body, user.id);
    return NextResponse.json({ product }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
