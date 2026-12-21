import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guards";
import { handleApiError } from "@/lib/errors";
import { createAdminBanner, listAdminBanners } from "@/lib/admin/banners";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const placement = searchParams.get("placement") ?? undefined;
    const banners = await listAdminBanners(placement);
    return NextResponse.json({ banners }, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();
    const body = await request.json();
    const banner = await createAdminBanner(body);
    return NextResponse.json({ banner }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
