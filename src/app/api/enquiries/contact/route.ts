import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { createContactEnquiry } from "@/lib/enquiries/service";
import { assertRateLimit, getClientIp } from "@/lib/security/rate-limit";

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request.headers);
    assertRateLimit({
      key: `contact-enquiry:${ip}`,
      maxRequests: 10,
      windowMs: 60_000,
    });

    const body = await request.json();
    const enquiry = await createContactEnquiry(body);
    return NextResponse.json({ enquiry }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
