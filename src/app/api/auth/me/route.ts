import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/guards";
import { handleApiError } from "@/lib/errors";

export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ user: null }, { status: 200 });
    }
    return NextResponse.json({ user: session.user }, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}
