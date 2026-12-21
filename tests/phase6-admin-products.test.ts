import { describe, expect, it, afterAll } from "vitest";
import { ProductStatus, Role } from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  archiveAdminProduct,
  createAdminProduct,
  getAdminProductById,
  listAdminProducts,
  updateAdminProduct,
  updateAdminProductStatus,
} from "@/lib/admin/products-service";
import { listPublishedProducts } from "@/lib/catalog/service";
import { adjustInventoryByAdmin } from "@/lib/inventory/service";
import {
  MAX_IMAGE_SIZE_BYTES,
  validateImageUploadBuffer,
} from "@/lib/media/validation";
import { requireAdmin } from "@/lib/auth/guards";
import { registerCustomer } from "@/lib/auth/service";
import { AppError } from "@/lib/errors";

const hasDatabase = Boolean(process.env.DATABASE_URL);
const describeDb = hasDatabase ? describe : describe.skip;

describe("Image Upload Security Validation (Magic Bytes, MIME & Size)", () => {
  it("accepts valid JPEG, PNG, and WebP buffers", () => {
    const jpegBuf = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const pngBuf = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const webpBuf = Buffer.from("RIFF1234WEBPxxxx", "ascii");

    expect(
      validateImageUploadBuffer({ buffer: jpegBuf, declaredMimeType: "image/jpeg" }).mimeType
    ).toBe("image/jpeg");
    expect(
      validateImageUploadBuffer({ buffer: pngBuf, declaredMimeType: "image/png" }).mimeType
    ).toBe("image/png");
    expect(
      validateImageUploadBuffer({ buffer: webpBuf, declaredMimeType: "image/webp" }).mimeType
    ).toBe("image/webp");
  });

  it("rejects spoofed files (HTML/SVG/script claiming to be JPEG) and oversized files", () => {
    const fakeSvg = Buffer.from("<svg onload=alert(1)></svg>", "utf8");
    expect(() =>
      validateImageUploadBuffer({ buffer: fakeSvg, declaredMimeType: "image/jpeg" })
    ).toThrow(AppError);

    const oversized = Buffer.alloc(MAX_IMAGE_SIZE_BYTES + 1, 0xff);
    expect(() =>
      validateImageUploadBuffer({ buffer: oversized, declaredMimeType: "image/jpeg" })
    ).toThrow(AppError);
  });
});

describeDb("Admin Product Management Dashboard — Live Neon Integration", () => {
  const runId = `adm-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  let createdProductId: string | null = null;
  let tempCustomerId: string | null = null;

  afterAll(async () => {
    if (createdProductId) {
      const vars = await prisma.productVariant.findMany({
        where: { productId: createdProductId },
        select: { id: true },
      });
      if (vars.length > 0) {
        await prisma.inventoryLog.deleteMany({
          where: { variantId: { in: vars.map((v) => v.id) } },
        });
      }
      await prisma.product.deleteMany({ where: { id: createdProductId } });
    }
    if (tempCustomerId) {
      await prisma.user.deleteMany({ where: { id: tempCustomerId } });
    }
    await prisma.$disconnect();
  });

  it("creates DRAFT product with multiple images & variants, keeps DRAFT hidden on storefront, publishes to storefront, records InventoryLog, and archives safely", async () => {
    const admin = await prisma.user.findFirstOrThrow({
      where: { role: Role.ADMIN },
    });
    const category = await prisma.category.findFirstOrThrow({
      where: { isActive: true },
    });

    // 1. Admin creates DRAFT product with 2 variants and 2 gallery images
    const created = await createAdminProduct(
      {
        title: `Royal Kundan Test Necklace ${runId}`,
        slug: `royal-kundan-test-${runId}`,
        shortDescription: "Admin created test piece",
        description: "Full boutique description",
        categoryId: category.id,
        status: "DRAFT",
        isFeatured: true,
        isAntiTarnish: true,
        specifications: {
          material: "Brass",
          plating: "Champagne Gold",
          occasion: "Wedding",
        },
        variants: [
          {
            sku: `ADM-GOLD-${runId}`,
            name: "Gold",
            priceINR: 499,
            compareAtPriceINR: 899,
            stockQty: 12,
            isDefault: true,
            isActive: true,
          },
          {
            sku: `ADM-ROSE-${runId}`,
            name: "Rose Gold",
            priceINR: 549,
            compareAtPriceINR: 949,
            stockQty: 8,
            isDefault: false,
            isActive: true,
          },
        ],
        images: [
          {
            url: "/images/cat-necklaces.jpg",
            altText: "Front view",
            isPrimary: true,
            sortOrder: 0,
          },
          {
            url: "/images/cat-sets.jpg",
            altText: "Detail view",
            isPrimary: false,
            sortOrder: 1,
          },
        ],
      },
      admin.id
    );

    createdProductId = created.id;
    expect(created.status).toBe(ProductStatus.DRAFT);
    expect(created.variants).toHaveLength(2);
    expect(created.images).toHaveLength(2);
    expect(created.images.filter((i) => i.isPrimary)).toHaveLength(1);

    // 2. DRAFT product must NOT appear on public storefront
    const storefrontDraftCheck = await listPublishedProducts({
      q: runId,
      sort: "featured",
      page: 1,
      limit: 12,
    });
    expect(storefrontDraftCheck.products.some((p) => p.id === created.id)).toBe(false);

    // 3. Admin publishes product -> appears immediately on public storefront
    await updateAdminProductStatus(created.id, ProductStatus.ACTIVE);
    const storefrontLiveCheck = await listPublishedProducts({
      q: runId,
      sort: "featured",
      page: 1,
      limit: 12,
    });
    expect(storefrontLiveCheck.products.some((p) => p.id === created.id)).toBe(true);

    // 4. Admin edits product (reorders images, flips primary image, updates title)
    const edited = await updateAdminProduct(
      created.id,
      {
        title: `Royal Kundan Updated ${runId}`,
        slug: created.slug,
        categoryId: category.id,
        status: "ACTIVE",
        isFeatured: true,
        isAntiTarnish: true,
        specifications: { material: "Brass", occasion: "Festive" },
        variants: created.variants.map((v) => ({
          id: v.id,
          sku: v.sku,
          name: v.name,
          priceINR: v.priceINR,
          compareAtPriceINR: v.compareAtPriceINR,
          stockQty: v.stockQty,
          lowStockThreshold: v.lowStockThreshold,
          isDefault: v.isDefault,
          isActive: v.isActive,
        })),
        images: [
          {
            id: created.images[1].id,
            url: created.images[1].url,
            altText: "New Primary View",
            isPrimary: true,
            sortOrder: 0,
          },
          {
            id: created.images[0].id,
            url: created.images[0].url,
            altText: "Secondary View",
            isPrimary: false,
            sortOrder: 1,
          },
        ],
      },
      admin.id
    );
    expect(edited.title).toContain("Updated");
    expect(edited.images[0].id).toBe(created.images[1].id);
    expect(edited.images[0].isPrimary).toBe(true);

    // 5. Stock adjustment is recorded in InventoryLog
    const primaryVariant = edited.variants[0];
    const adj = await adjustInventoryByAdmin({
      variantId: primaryVariant.id,
      changeQty: -3,
      adminUserId: admin.id,
      referenceId: "ADMIN_AUDIT_TEST",
    });
    expect(adj.stockQty).toBe(9);

    const detail = await getAdminProductById(created.id);
    expect(
      detail.inventoryLogs.some(
        (l) => l.changeQty === -3 && l.balanceAfterQty === 9
      )
    ).toBe(true);

    // 6. Admin listing search works & Archive hides product from storefront safely
    const adminList = await listAdminProducts({ q: runId });
    expect(adminList.products.some((p) => p.id === created.id)).toBe(true);

    const archived = await archiveAdminProduct(created.id);
    expect(archived.status).toBe(ProductStatus.ARCHIVED);

    const storefrontAfterArchive = await listPublishedProducts({
      q: runId,
      sort: "featured",
      page: 1,
      limit: 12,
    });
    expect(
      storefrontAfterArchive.products.some((p) => p.id === created.id)
    ).toBe(false);
  });

  it("blocks ordinary CUSTOMER accounts from Admin authorization (403 FORBIDDEN)", async () => {
    const cust = await registerCustomer({
      name: "Non-Admin Customer",
      email: `cust.${runId}@example.com`,
      password: "CustomerPass@123",
    });
    tempCustomerId = cust.user.id;

    await expect(requireAdmin(cust.rawToken)).rejects.toMatchObject({
      statusCode: 403,
      code: "FORBIDDEN",
    });
  });
});
