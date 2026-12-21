import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guards";
import { handleApiError } from "@/lib/errors";
import { listAdminContactEnquiries } from "@/lib/enquiries/service";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") ?? undefined;
    const q = searchParams.get("q") ?? undefined;

    const enquiries = await listAdminContactEnquiries({ status, q });
    return NextResponse.json({ enquiries }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
