import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { AppError } from "@/lib/errors";
import {
  deleteCloudImageByKey,
  getActiveStorageProvider,
} from "@/lib/media/storage";

function isSchemaPendingError(err: unknown): boolean {
  return (
    err instanceof Prisma.PrismaClientKnownRequestError &&
    (err.code === "P2021" || err.code === "P2022")
  );
}

/**
 * Counts all active database references to a storageKey or URL inside a
 * transaction so concurrent banner/category/product updates cannot create
 * dangling media links.
 */
async function countMediaReferencesTx(
  tx: Prisma.TransactionClient,
  storageKey: string,
  url: string
): Promise<number> {
  const [prodCount, catCount, colCount, bannerCount] = await Promise.all([
    tx.productImage.count({
      where: { OR: [{ storageKey }, { url }] },
    }),
    tx.category.count({
      where: { OR: [{ imageStorageKey: storageKey }, { imageUrl: url }] },
    }),
    tx.collection.count({
      where: { OR: [{ bannerStorageKey: storageKey }, { bannerUrl: url }] },
    }),
    tx.banner.count({
      where: {
        OR: [
          { desktopStorageKey: storageKey },
          { mobileStorageKey: storageKey },
          { desktopImageUrl: url },
          { mobileImageUrl: url },
        ],
      },
    }),
  ]);
  return prodCount + catCount + colCount + bannerCount;
}

export async function listMediaLibrary(folder?: string) {
  const provider = getActiveStorageProvider();

  try {
    const assets = await prisma.mediaAsset.findMany({
      where: folder && folder !== "all" ? { folder } : undefined,
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    // Compute live reference counts for each asset
    const enriched = await Promise.all(
      assets.map(async (asset) => {
        const refCount = await prisma.$transaction((tx) =>
          countMediaReferencesTx(tx, asset.storageKey, asset.url)
        );
        return {
          ...asset,
          referenceCount: refCount,
        };
      })
    );

    return { provider, migrationPending: false, assets: enriched };
  } catch (err) {
    if (isSchemaPendingError(err)) {
      return { provider, migrationPending: true, assets: [] };
    }
    throw err;
  }
}

export async function updateMediaAssetAltText(id: string, altText: string | null) {
  const existing = await prisma.mediaAsset.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError("Media asset not found.", 404, "MEDIA_NOT_FOUND");
  }
  return prisma.mediaAsset.update({
    where: { id },
    data: { altText },
  });
}

/**
 * Safely deletes a MediaAsset by its server-side ID (never trusting client
 * storageKey/URL). Runs inside a serializable/locked PostgreSQL transaction to
 * guarantee zero active references before deleting the DB row and cloud object.
 */
export async function safeDeleteMediaAsset(id: string) {
  const deleted = await prisma.$transaction(async (tx) => {
    // Row-lock the MediaAsset to prevent concurrent double-deletes
    const rows = await tx.$queryRaw<
      Array<{ id: string; storageKey: string; url: string; provider: string }>
    >(
      Prisma.sql`SELECT "id", "storageKey", "url", "provider" FROM "MediaAsset" WHERE "id" = ${id} FOR UPDATE`
    );

    const asset = rows[0];
    if (!asset) {
      throw new AppError("Media asset not found.", 404, "MEDIA_NOT_FOUND");
    }

    const refCount = await countMediaReferencesTx(
      tx,
      asset.storageKey,
      asset.url
    );
    if (refCount > 0) {
      throw new AppError(
        `Cannot delete media asset: it is still referenced by ${refCount} product, category, collection, or banner record(s). Replace or remove those references first.`,
        409,
        "MEDIA_IN_USE"
      );
    }

    await tx.mediaAsset.delete({ where: { id: asset.id } });
    return asset;
  });

  // Only delete from S3 / Cloudinary AFTER DB deletion commits cleanly
  await deleteCloudImageByKey(deleted.storageKey, deleted.provider);
  return { deletedId: deleted.id };
}
