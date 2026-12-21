import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { createCustomHamperEnquiry } from "@/lib/enquiries/service";
import { assertRateLimit, getClientIp } from "@/lib/security/rate-limit";

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request.headers);
    assertRateLimit({
      key: `hamper-enquiry:${ip}`,
      maxRequests: 10,
      windowMs: 60_000,
    });

    const body = await request.json();
    const enquiry = await createCustomHamperEnquiry(body);
    return NextResponse.json({ enquiry }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
