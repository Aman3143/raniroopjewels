import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { requireAdmin } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { uploadMediaToCloud } from "@/lib/media/storage";
import { AppError, handleApiError } from "@/lib/errors";
import { assertRateLimit } from "@/lib/security/rate-limit";

export async function POST(request: NextRequest) {
  try {
    const { user: admin } = await requireAdmin();
    assertRateLimit({
      key: `admin-media-upload:${admin.id}`,
      maxRequests: 30,
      windowMs: 60_000,
    });

    const formData = await request.formData();
    const folderRaw = formData.get("folder");
    const altTextRaw = formData.get("altText");
    const folder = typeof folderRaw === "string" ? folderRaw : "products";
    const altText =
      typeof altTextRaw === "string" && altTextRaw.trim()
        ? altTextRaw.trim().slice(0, 200)
        : null;

    const files = formData.getAll("files");
    if (files.length === 0) {
      const single = formData.get("file");
      if (single) files.push(single);
    }

    if (files.length === 0) {
      throw new AppError("No image file was provided.", 400, "MISSING_FILE");
    }

    if (files.length > 10) {
      throw new AppError(
        "You can upload at most 10 images in a single batch.",
        400,
        "TOO_MANY_FILES"
      );
    }

    const uploaded = [];
    for (const entry of files) {
      if (!(entry instanceof File)) {
        throw new AppError("Invalid file upload entry.", 400, "INVALID_FILE");
      }
      const arrayBuffer = await entry.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const result = await uploadMediaToCloud({
        buffer,
        declaredMimeType: entry.type || null,
        originalFilename: entry.name || null,
        folder,
      });

      // Persist metadata in MediaAsset registry (tolerates pending migration)
      let assetId: string | null = null;
      try {
        const asset = await prisma.mediaAsset.create({
          data: {
            url: result.url,
            storageKey: result.storageKey,
            provider: result.provider,
            folder: result.folder,
            mimeType: result.mimeType,
            fileSizeBytes: result.fileSizeBytes,
            altText,
            uploadedById: admin.id,
          },
        });
        assetId = asset.id;
      } catch (dbErr) {
        if (
          !(
            dbErr instanceof Prisma.PrismaClientKnownRequestError &&
            (dbErr.code === "P2021" || dbErr.code === "P2022")
          )
        ) {
          throw dbErr;
        }
      }

      uploaded.push({
        id: assetId,
        ...result,
        altText,
        originalName: entry.name,
      });
    }

    return NextResponse.json({ images: uploaded }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
