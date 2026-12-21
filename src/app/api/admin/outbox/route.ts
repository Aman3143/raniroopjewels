import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guards";
import { handleApiError } from "@/lib/errors";
import { listOutboxEvents } from "@/lib/outbox/service";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const limitParam = Number(searchParams.get("limit") ?? "30");
    const limit = Number.isFinite(limitParam)
      ? Math.min(Math.max(1, limitParam), 100)
      : 30;

    const events = await listOutboxEvents(limit);
    return NextResponse.json({ events });
  } catch (error) {
    return handleApiError(error);
  }
}
