import { NextResponse } from "next/server";
import { listActiveCollections } from "@/lib/catalog/service";
import { handleApiError } from "@/lib/errors";

export async function GET() {
  try {
    const collections = await listActiveCollections();
    return NextResponse.json(
      { collections },
      {
        status: 200,
        headers: {
          "Cache-Control":
            "public, max-age=60, s-maxage=120, stale-while-revalidate=300",
        },
      }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
