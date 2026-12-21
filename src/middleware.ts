import { NextRequest, NextResponse } from "next/server";
import { validateMutationOrigin } from "@/lib/security/origin";

export function middleware(request: NextRequest) {
  const result = validateMutationOrigin({
    method: request.method,
    pathname: request.nextUrl.pathname,
    originHeader: request.headers.get("origin"),
    refererHeader: request.headers.get("referer"),
    secFetchSiteHeader: request.headers.get("sec-fetch-site"),
    hostHeader: request.headers.get("host"),
    forwardedHostHeader: request.headers.get("x-forwarded-host"),
  });

  if (!result.allowed) {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_ORIGIN",
          message: result.reason ?? "Cross-origin request blocked.",
        },
      },
      { status: 403 }
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/api/:path*"],
};
