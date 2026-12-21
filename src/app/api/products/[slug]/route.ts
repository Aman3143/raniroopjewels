import { NextRequest, NextResponse } from "next/server";
import { getPublishedProductBySlug } from "@/lib/catalog/service";
import { handleApiError } from "@/lib/errors";

interface RouteParams {
  params: Promise<{ slug: string }>;
}

export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { slug } = await params;
    const product = await getPublishedProductBySlug(slug);
    return NextResponse.json({ product }, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}
