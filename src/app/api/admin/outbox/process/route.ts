import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guards";
import { handleApiError } from "@/lib/errors";
import { processPendingOutboxEvents } from "@/lib/outbox/service";

export async function POST() {
  try {
    await requireAdmin();
    const summary = await processPendingOutboxEvents({ limit: 25 });
    return NextResponse.json({ summary });
  } catch (error) {
    return handleApiError(error);
  }
}
