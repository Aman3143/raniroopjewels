import { NextResponse } from "next/server";
import { logoutByRawToken } from "@/lib/auth/service";
import {
  clearSessionCookie,
  getRawSessionTokenFromCookies,
} from "@/lib/auth/session";
import { handleApiError } from "@/lib/errors";

export async function POST() {
  try {
    const rawToken = await getRawSessionTokenFromCookies();
    await logoutByRawToken(rawToken);
    await clearSessionCookie();

    return NextResponse.json({ loggedOut: true }, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}
