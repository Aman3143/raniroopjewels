import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { ProductStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import sitemap from "@/app/sitemap";
import robots from "@/app/robots";
import {
  buildAbsoluteUrl,
  buildCollectionMetadata,
  buildGlobalMetadata,
  buildProductJsonLd,
  buildProductMetadata,
  getSiteUrl,
  serializeJsonLd,
} from "@/lib/seo";
import { getPublishedProductBySlug } from "@/lib/catalog/service";

const TAG = `p72-${Date.now()}`;
const activeSlug = `p72-active-${TAG}`;
const draftSlug = `p72-draft-${TAG}`;
const archivedSlug = `p72-archived-${TAG}`;
const activeColSlug = `p72-col-${TAG}`;
const inactiveColSlug = `p72-inactive-col-${TAG}`;

let categoryId = "";
let activeProdId = "";
let draftProdId = "";
let archivedProdId = "";
let activeColId = "";
let inactiveColId = "";

describe("Phase 7.2 — Full SEO Implementation (Sitemap, Robots, Metadata, Canonical, JSON-LD)", () => {
  beforeAll(async () => {
    const cat = await prisma.category.findFirstOrThrow({
      where: { isActive: true },
    });
    categoryId = cat.id;

    const [activeProd, draftProd, archivedProd, activeCol, inactiveCol] =
      await Promise.all([
        prisma.product.create({
          data: {
            title: `Phase72 Gold Pendant </script><img src=x>`,
            slug: activeSlug,
            shortDescription: "Anti-tarnish pendant for SEO verification",
            categoryId,
            status: ProductStatus.ACTIVE,
            images: {
              create: {
                url: "/images/rr/img_1.jpg",
                altText: "Gold Pendant",
                sortOrder: 0,
                isPrimary: true,
              },
            },
            variants: {
              create: {
                sku: `SKU-${TAG}-ACT`,
                name: "18K Gold Plated",
                priceInPaise: BigInt(64900),
                stockQty: 4,
                isDefault: true,
                isActive: true,
              },
            },
          },
        }),
        prisma.product.create({
          data: {
            title: `Phase72 Draft ${TAG}`,
            slug: draftSlug,
            categoryId,
            status: ProductStatus.DRAFT,
            variants: {
              create: {
                sku: `SKU-${TAG}-DRF`,
                name: "Default",
                priceInPaise: BigInt(39900),
                stockQty: 5,
                isDefault: true,
                isActive: true,
              },
            },
          },
        }),
        prisma.product.create({
          data: {
            title: `Phase72 Archived ${TAG}`,
            slug: archivedSlug,
            categoryId,
            status: ProductStatus.ARCHIVED,
            variants: {
              create: {
                sku: `SKU-${TAG}-ARC`,
                name: "Default",
                priceInPaise: BigInt(39900),
                stockQty: 5,
                isDefault: true,
                isActive: true,
              },
            },
          },
        }),
        prisma.collection.create({
          data: {
            name: `Phase72 Active Collection ${TAG}`,
            slug: activeColSlug,
            isActive: true,
            sortOrder: 1,
          },
        }),
        prisma.collection.create({
          data: {
            name: `Phase72 Inactive Collection ${TAG}`,
            slug: inactiveColSlug,
            isActive: false,
            sortOrder: 2,
          },
        }),
      ]);

    activeProdId = activeProd.id;
    draftProdId = draftProd.id;
    archivedProdId = archivedProd.id;
    activeColId = activeCol.id;
    inactiveColId = inactiveCol.id;
  });

  afterAll(async () => {
    const colIds = [activeColId, inactiveColId].filter(Boolean);
    if (colIds.length > 0) {
      await prisma.collection.deleteMany({ where: { id: { in: colIds } } });
    }
    const prodIds = [activeProdId, draftProdId, archivedProdId].filter(Boolean);
    if (prodIds.length > 0) {
      await prisma.productImage.deleteMany({
        where: { productId: { in: prodIds } },
      });
      await prisma.productVariant.deleteMany({
        where: { productId: { in: prodIds } },
      });
      await prisma.product.deleteMany({ where: { id: { in: prodIds } } });
    }
  });

  it("1. Validates APP_URL and builds clean canonical absolute URLs", () => {
    expect(getSiteUrl("https://raniroop.in/extra").toString()).toBe(
      "https://raniroop.in/"
    );
    expect(getSiteUrl("not-a-valid-url").toString()).toBe(
      "http://localhost:3000/"
    );
    expect(buildAbsoluteUrl("/products/ring-1", "https://raniroop.in")).toBe(
      "https://raniroop.in/products/ring-1"
    );
  });

  it("2. Sitemap includes active products/collections/categories, excludes DRAFT/ARCHIVED/inactive, and prevents duplicates", async () => {
    const entries = await sitemap();
    const urls = entries.map((e) => e.url);

    // No duplicates
    expect(new Set(urls).size).toBe(urls.length);

    // Includes active records with canonical URLs and real lastModified
    const activeProdEntry = entries.find((e) =>
      e.url.endsWith(`/products/${activeSlug}`)
    );
    expect(activeProdEntry).toBeDefined();
    expect(activeProdEntry?.lastModified).toBeInstanceOf(Date);
    expect(urls.some((u) => u.endsWith(`/collections/${activeColSlug}`))).toBe(
      true
    );

    // Strictly excludes DRAFT, ARCHIVED, and inactive collections
    expect(urls.some((u) => u.includes(draftSlug))).toBe(false);
    expect(urls.some((u) => u.includes(archivedSlug))).toBe(false);
    expect(urls.some((u) => u.includes(inactiveColSlug))).toBe(false);
  });

  it("3. Robots.txt disallows private/admin routes and exposes absolute sitemap URL", () => {
    const cfg = robots();
    const rules = Array.isArray(cfg.rules) ? cfg.rules : [cfg.rules];
    const disallow = rules.flatMap((r) =>
      Array.isArray(r.disallow) ? r.disallow : r.disallow ? [r.disallow] : []
    );

    expect(disallow).toContain("/admin");
    expect(disallow).toContain("/checkout");
    expect(disallow).toContain("/account");
    expect(disallow).toContain("/api");
    expect(cfg.sitemap).toMatch(/^https?:\/\/.+\/sitemap\.xml$/);
  });

  it("4. Configures global Open Graph, Twitter, and dynamic product/collection canonical metadata + 404 noindex", async () => {
    const rootMetadata = buildGlobalMetadata();
    expect(rootMetadata.metadataBase).toBeInstanceOf(URL);
    expect(rootMetadata.openGraph).toBeDefined();
    expect(rootMetadata.twitter).toBeDefined();

    const prodMeta = await buildProductMetadata(activeSlug);
    expect(prodMeta.alternates?.canonical).toBe(`/products/${activeSlug}`);
    expect(prodMeta.openGraph?.url).toBe(`/products/${activeSlug}`);

    const missingProdMeta = await buildProductMetadata(draftSlug);
    expect(missingProdMeta.title).toBe("Product Not Found");
    expect(missingProdMeta.robots).toEqual({ index: false, follow: false });

    const colMeta = await buildCollectionMetadata(activeColSlug);
    expect(colMeta.alternates?.canonical).toBe(`/collections/${activeColSlug}`);

    const missingColMeta = await buildCollectionMetadata(inactiveColSlug);
    expect(missingColMeta.title).toBe("Collection Not Found");
    expect(missingColMeta.robots).toEqual({ index: false, follow: false });
  });

  it("5. Builds accurate JSON-LD Product, Offer, and BreadcrumbList with zero invented fields and safe script escaping", async () => {
    const product = await getPublishedProductBySlug(activeSlug);
    const jsonLd = buildProductJsonLd(product, "https://raniroop.in");

    expect(jsonLd["@context"]).toBe("https://schema.org");
    const [productNode, breadcrumbNode] = jsonLd["@graph"] as Array<
      Record<string, unknown>
    >;

    expect(productNode["@type"]).toBe("Product");
    expect(productNode.sku).toBe(`SKU-${TAG}-ACT`);
    expect(productNode.url).toBe(`https://raniroop.in/products/${activeSlug}`);

    // Never invents ratings, reviews, GTINs, or MPNs
    expect("aggregateRating" in productNode).toBe(false);
    expect("review" in productNode).toBe(false);
    expect("gtin" in productNode).toBe(false);
    expect("mpn" in productNode).toBe(false);

    const offer = productNode.offers as Record<string, unknown>;
    expect(offer["@type"]).toBe("Offer");
    expect(offer.priceCurrency).toBe("INR");
    expect(offer.price).toBe("649.00");
    expect(offer.availability).toBe("https://schema.org/InStock");

    expect(breadcrumbNode["@type"]).toBe("BreadcrumbList");
    const items = breadcrumbNode.itemListElement as Array<
      Record<string, unknown>
    >;
    expect(items).toHaveLength(4);
    expect(items[0].name).toBe("Home");
    expect(items[3].item).toBe(`https://raniroop.in/products/${activeSlug}`);

    // Safe JSON-LD serialization escapes </script> and HTML tags
    const serialized = serializeJsonLd(jsonLd);
    expect(serialized).not.toContain("</script>");
    expect(serialized).not.toContain("<img");
    expect(serialized).toContain("\\u003c/script\\u003e");
  });
});
