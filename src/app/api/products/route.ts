import { NextRequest, NextResponse } from "next/server";
import { productListQuerySchema } from "@/lib/validation/catalog";
import { listPublishedProducts } from "@/lib/catalog/service";
import { handleApiError } from "@/lib/errors";

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const raw: Record<string, string> = {};
    for (const key of [
      "q",
      "category",
      "collection",
      "minPrice",
      "maxPrice",
      "sort",
      "page",
      "limit",
    ]) {
      const val = sp.get(key);
      if (val !== null && val !== "") {
        raw[key] = val;
      }
    }

    const parsed = productListQuerySchema.parse(raw);
    const result = await listPublishedProducts(parsed);
    return NextResponse.json(result, {
      status: 200,
      headers: {
        "Cache-Control":
          "public, max-age=30, s-maxage=60, stale-while-revalidate=120",
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
