import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/guards";
import { handleApiError } from "@/lib/errors";
import {
  safeDeleteMediaAsset,
  updateMediaAssetAltText,
} from "@/lib/media/service";

const updateAltSchema = z
  .object({
    altText: z.string().trim().max(200).nullable(),
  })
  .strict();

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const body = await request.json();
    const { altText } = updateAltSchema.parse(body);
    const asset = await updateMediaAssetAltText(id, altText);
    return NextResponse.json({ asset }, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const result = await safeDeleteMediaAsset(id);
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}
