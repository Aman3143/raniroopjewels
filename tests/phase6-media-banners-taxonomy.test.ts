import { describe, it, expect, afterAll } from "vitest";
import { ProductStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/guards";
import {
  MAX_IMAGE_SIZE_BYTES,
  validateImageUploadBuffer,
  validateSafeImageUrl,
  validateSafeStorageKey,
} from "@/lib/media/validation";
import {
  getActiveStorageProvider,
  uploadMediaToCloud,
} from "@/lib/media/storage";
import {
  createAdminCategory,
  createAdminCollection,
  deleteAdminCategory,
  deleteAdminCollection,
  listAdminCollections,
  updateAdminCategory,
  updateAdminCollection,
} from "@/lib/admin/taxonomy";
import {
  listMediaLibrary,
  safeDeleteMediaAsset,
  updateMediaAssetAltText,
} from "@/lib/media/service";
import {
  createAdminBanner,
  deleteAdminBanner,
  getActiveStorefrontHomeData,
  updateAdminBanner,
} from "@/lib/admin/banners";

const TAG = `p6-${Date.now()}`;
const createdCategoryIds: string[] = [];
const createdCollectionIds: string[] = [];
const createdProductIds: string[] = [];
const createdBannerIds: string[] = [];
const createdMediaIds: string[] = [];

// Minimal valid magic-byte buffers
const VALID_PNG = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);
const VALID_JPEG = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
]);
const SPOOFED_SVG = Buffer.from("<svg><script>alert(1)</script></svg>");

describe("Phase 6 — Media Storage Validation, Category CRUD, Banner CRUD & Homepage Integration", () => {
  afterAll(async () => {
    if (createdProductIds.length > 0) {
      await prisma.product.deleteMany({
        where: { id: { in: createdProductIds } },
      });
    }
    if (createdCategoryIds.length > 0) {
      await prisma.category.deleteMany({
        where: { id: { in: createdCategoryIds } },
      });
    }
    if (createdBannerIds.length > 0) {
      await prisma.banner.deleteMany({
        where: { id: { in: createdBannerIds } },
      });
    }
    if (createdCollectionIds.length > 0) {
      await prisma.collection.deleteMany({
        where: { id: { in: createdCollectionIds } },
      });
    }
    if (createdMediaIds.length > 0) {
      await prisma.mediaAsset.deleteMany({
        where: { id: { in: createdMediaIds } },
      });
    }
  });

  it("1. Validates magic bytes, MIME types, extensions, 5 MB limit, storage keys, and HTTPS URLs", () => {
    const pngRes = validateImageUploadBuffer({
      buffer: VALID_PNG,
      declaredMimeType: "image/png",
      originalFilename: "banner.png",
    });
    expect(pngRes.mimeType).toBe("image/png");
    expect(pngRes.extension).toBe("png");

    // Rejects spoofed SVG disguised as .png
    expect(() =>
      validateImageUploadBuffer({
        buffer: SPOOFED_SVG,
        declaredMimeType: "image/png",
        originalFilename: "evil.png",
      })
    ).toThrow(/not a valid JPEG, PNG, WebP, or AVIF/i);

    // Rejects disallowed extension
    expect(() =>
      validateImageUploadBuffer({
        buffer: VALID_PNG,
        declaredMimeType: "image/png",
        originalFilename: "evil.svg",
      })
    ).toThrow(/Unsupported file extension/i);

    // Rejects oversized (> 5 MB) payload
    const oversized = Buffer.alloc(MAX_IMAGE_SIZE_BYTES + 1);
    VALID_JPEG.copy(oversized);
    expect(() =>
      validateImageUploadBuffer({
        buffer: oversized,
        declaredMimeType: "image/jpeg",
        originalFilename: "huge.jpg",
      })
    ).toThrow(/5 MB/i);

    // Rejects path traversal in storage keys & insecure URLs
    expect(() => validateSafeStorageKey("../secret.jpg")).toThrow(
      /Invalid media storage key/i
    );
    expect(() => validateSafeImageUrl("http://insecure.example/a.jpg")).toThrow(
      /must use HTTPS/i
    );
    expect(validateSafeImageUrl("/images/rr/img_8.jpg")).toBe(
      "/images/rr/img_8.jpg"
    );
    expect(validateSafeImageUrl("https://cdn.example.com/a.webp")).toBe(
      "https://cdn.example.com/a.webp"
    );
  });

  it("2. Detects S3 vs Cloudinary provider cleanly and returns 503 when unconfigured", async () => {
    const prevBucket = process.env.AWS_S3_BUCKET;
    const prevRegion = process.env.AWS_REGION;
    const prevCloud = process.env.CLOUDINARY_CLOUD_NAME;
    try {
      delete process.env.AWS_S3_BUCKET;
      delete process.env.AWS_REGION;
      delete process.env.CLOUDINARY_CLOUD_NAME;

      expect(getActiveStorageProvider()).toBe("none");
      await expect(
        uploadMediaToCloud({
          buffer: VALID_PNG,
          declaredMimeType: "image/png",
          originalFilename: "test.png",
          folder: "banners",
        })
      ).rejects.toThrow(/Persistent image storage is not configured/i);

      process.env.AWS_S3_BUCKET = "test-bucket-only";
      process.env.AWS_REGION = "ap-south-1";
      expect(getActiveStorageProvider()).toBe("s3");
    } finally {
      if (prevBucket === undefined) delete process.env.AWS_S3_BUCKET;
      else process.env.AWS_S3_BUCKET = prevBucket;
      if (prevRegion === undefined) delete process.env.AWS_REGION;
      else process.env.AWS_REGION = prevRegion;
      if (prevCloud === undefined) delete process.env.CLOUDINARY_CLOUD_NAME;
      else process.env.CLOUDINARY_CLOUD_NAME = prevCloud;
    }
  });

  it("3. Rejects unauthenticated callers at requireAdmin() boundary", async () => {
    await expect(requireAdmin(null)).rejects.toThrow(/Authentication required/i);
  });

  it("4. Live Neon DB: Category CRUD enforces unique slugs, updates image/order, and blocks deleting categories with products", async () => {
    const cat = await createAdminCategory({
      name: `Phase6 Category ${TAG}`,
      slug: `phase6-cat-${TAG}`,
      imageUrl: "/images/rr/img_11.jpg",
      imageAlt: "Category preview",
      sortOrder: 99,
      isActive: true,
    });
    createdCategoryIds.push(cat.id);

    // Duplicate slug rejected
    await expect(
      createAdminCategory({
        name: "Duplicate",
        slug: `phase6-cat-${TAG}`,
      })
    ).rejects.toThrow(/already exists/i);

    // Update category image & sort order
    const updated = await updateAdminCategory(cat.id, {
      imageUrl: "/images/rr/img_7.jpg",
      sortOrder: 50,
      isActive: false,
    });
    expect(updated.imageUrl).toBe("/images/rr/img_7.jpg");
    expect(updated.sortOrder).toBe(50);
    expect(updated.isActive).toBe(false);

    // Attach a product -> deleting category must be blocked (409 CATEGORY_HAS_PRODUCTS)
    const prod = await prisma.product.create({
      data: {
        title: `Phase6 Product ${TAG}`,
        slug: `phase6-prod-${TAG}`,
        categoryId: cat.id,
        status: ProductStatus.DRAFT,
      },
    });
    createdProductIds.push(prod.id);

    await expect(deleteAdminCategory(cat.id)).rejects.toThrow(
      /product\(s\) belong to it/i
    );

    // Remove product -> empty category deletes cleanly
    await prisma.product.delete({ where: { id: prod.id } });
    createdProductIds.length = 0;

    const delRes = await deleteAdminCategory(cat.id);
    expect(delRes.deletedId).toBe(cat.id);
    createdCategoryIds.length = 0;
  });

  it("5. Live Neon DB: Banner CRUD replaces image, toggles active state, and homepage returns active banners only", async () => {
    const activeBanner = await createAdminBanner({
      placement: "HERO",
      title: `Active Hero ${TAG}`,
      desktopImageUrl: "/images/rr/img_8.jpg",
      altText: "Active hero banner",
      sortOrder: 0,
      isActive: true,
    });
    const inactiveBanner = await createAdminBanner({
      placement: "HERO",
      title: `Hidden Hero ${TAG}`,
      desktopImageUrl: "/images/rr/img_3.jpg",
      altText: "Inactive hero banner",
      sortOrder: 1,
      isActive: false,
    });
    createdBannerIds.push(activeBanner.id, inactiveBanner.id);

    const homeData = await getActiveStorefrontHomeData();
    const heroIds = homeData.heroBanners.map((b) => b.id);
    expect(heroIds).toContain(activeBanner.id);
    expect(heroIds).not.toContain(inactiveBanner.id);

    // Replace desktop image cleanly
    const replaced = await updateAdminBanner(activeBanner.id, {
      desktopImageUrl: "/images/rr/img_4.jpg",
      altText: "Replaced hero banner",
    });
    expect(replaced.desktopImageUrl).toBe("/images/rr/img_4.jpg");

    // Safe delete
    await deleteAdminBanner(activeBanner.id);
    await deleteAdminBanner(inactiveBanner.id);
    createdBannerIds.length = 0;
  });

  it("6. Live Neon DB: Collection CRUD persists sortOrder, attaches/detaches products, and deletes safely without deleting products", async () => {
    const existingProduct = await prisma.product.findFirst({
      select: { id: true },
    });
    expect(existingProduct).not.toBeNull();
    const prodId = existingProduct!.id;

    const col = await createAdminCollection({
      name: `Phase6 Edit ${TAG}`,
      slug: `phase6-col-${TAG}`,
      type: "MERCHANDISING",
      description: "Curated bridal edit",
      bannerUrl: "/images/rr/img_7.jpg",
      bannerAlt: "Bridal edit banner",
      sortOrder: 7,
      isActive: true,
      productIds: [prodId],
    });
    createdCollectionIds.push(col.id);

    expect(col.sortOrder).toBe(7);
    expect(col.products.map((p) => p.id)).toEqual([prodId]);

    // Update sortOrder & detach products
    const updated = await updateAdminCollection(col.id, {
      sortOrder: 3,
      productIds: [],
      isActive: false,
    });
    expect(updated.sortOrder).toBe(3);
    expect(updated.products).toHaveLength(0);
    expect(updated.isActive).toBe(false);

    // Listing reflects persisted sortOrder
    const allCols = await listAdminCollections();
    const found = allCols.find((c) => c.id === col.id);
    expect(found?.sortOrder).toBe(3);

    // Safe delete preserves existing product
    const delRes = await deleteAdminCollection(col.id);
    expect(delRes.deletedId).toBe(col.id);
    createdCollectionIds.length = 0;

    const productStillExists = await prisma.product.findUnique({
      where: { id: prodId },
    });
    expect(productStillExists).not.toBeNull();
  });

  it("7. Live Neon DB: MediaAsset enforces transactional reference-safe deletion (409 MEDIA_IN_USE) and altText updates", async () => {
    const storageKey = `rani-roop/banners/test-${TAG}.jpg`;
    const url = `https://cdn.example.com/${storageKey}`;

    const asset = await prisma.mediaAsset.create({
      data: {
        url,
        storageKey,
        provider: "s3",
        folder: "banners",
        mimeType: "image/jpeg",
        fileSizeBytes: 24576,
        altText: "Initial alt text",
      },
    });
    createdMediaIds.push(asset.id);

    // Update alt text cleanly
    const updatedAsset = await updateMediaAssetAltText(
      asset.id,
      "Updated boutique banner alt"
    );
    expect(updatedAsset.altText).toBe("Updated boutique banner alt");

    // Reference asset from a Banner -> deletion MUST be blocked with 409 MEDIA_IN_USE
    const banner = await createAdminBanner({
      placement: "PROMO_STRIP",
      title: `Ref Banner ${TAG}`,
      desktopImageUrl: url,
      desktopStorageKey: storageKey,
      isActive: false,
    });
    createdBannerIds.push(banner.id);

    const library = await listMediaLibrary("banners");
    const entry = library.assets.find((a) => a.id === asset.id);
    expect(entry?.referenceCount).toBeGreaterThanOrEqual(1);

    await expect(safeDeleteMediaAsset(asset.id)).rejects.toThrow(
      /still referenced/i
    );

    // Remove banner reference -> safeDeleteMediaAsset succeeds cleanly
    await deleteAdminBanner(banner.id);
    createdBannerIds.length = 0;

    const delRes = await safeDeleteMediaAsset(asset.id);
    expect(delRes.deletedId).toBe(asset.id);
    createdMediaIds.length = 0;

    const afterDelete = await prisma.mediaAsset.findUnique({
      where: { id: asset.id },
    });
    expect(afterDelete).toBeNull();
  });
});
