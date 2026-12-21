import { NextRequest } from "next/server";
import { assertPasswordResetConfigured } from "@/lib/auth/service";
import { handleApiError } from "@/lib/errors";
import { assertRateLimit, getClientIp } from "@/lib/security/rate-limit";

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request.headers);
    assertRateLimit({
      key: `auth:forgot-password:ip:${ip}`,
      maxRequests: 5,
      windowMs: 15 * 60_000,
    });
    assertPasswordResetConfigured();
  } catch (err) {
    return handleApiError(err);
  }
}
