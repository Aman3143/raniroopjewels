import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guards";
import { handleApiError } from "@/lib/errors";
import { updateAdminContactEnquiry } from "@/lib/enquiries/service";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const body = await request.json();
    const enquiry = await updateAdminContactEnquiry(id, body);
    return NextResponse.json({ enquiry }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
