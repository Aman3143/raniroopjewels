import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/guards";
import { handleApiError } from "@/lib/errors";
import { listCustomerEnquiries } from "@/lib/enquiries/service";

export async function GET() {
  try {
    const { user } = await requireAuth();
    const enquiries = await listCustomerEnquiries(user.email);
    return NextResponse.json(enquiries, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
