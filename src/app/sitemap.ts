import type { MetadataRoute } from "next";
import { ProductStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { buildAbsoluteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [
    {
      url: buildAbsoluteUrl("/"),
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: buildAbsoluteUrl("/shop"),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: buildAbsoluteUrl("/custom-hampers"),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: buildAbsoluteUrl("/about"),
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: buildAbsoluteUrl("/contact"),
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: buildAbsoluteUrl("/faq"),
      changeFrequency: "monthly",
      priority: 0.5,
    },
  ];

  try {
    const [products, categories, collections] = await Promise.all([
      prisma.product.findMany({
        where: {
          status: ProductStatus.ACTIVE,
          category: { isActive: true },
          variants: { some: { isActive: true } },
        },
        select: { slug: true, updatedAt: true },
        orderBy: { updatedAt: "desc" },
      }),
      prisma.category.findMany({
        where: { isActive: true },
        select: { slug: true, updatedAt: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      }),
      prisma.collection.findMany({
        where: { isActive: true },
        select: { slug: true, updatedAt: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      }),
    ]);

    const seenUrls = new Set(entries.map((e) => e.url));

    for (const p of products) {
      const url = buildAbsoluteUrl(`/products/${p.slug}`);
      if (seenUrls.has(url)) continue;
      seenUrls.add(url);
      entries.push({
        url,
        lastModified: p.updatedAt,
        changeFrequency: "weekly",
        priority: 0.85,
      });
    }

    for (const col of collections) {
      const url = buildAbsoluteUrl(`/collections/${col.slug}`);
      if (seenUrls.has(url)) continue;
      seenUrls.add(url);
      entries.push({
        url,
        lastModified: col.updatedAt,
        changeFrequency: "weekly",
        priority: 0.75,
      });
    }

    for (const cat of categories) {
      const url = buildAbsoluteUrl(`/collections/${cat.slug}`);
      if (seenUrls.has(url)) continue;
      seenUrls.add(url);
      entries.push({
        url,
        lastModified: cat.updatedAt,
        changeFrequency: "weekly",
        priority: 0.75,
      });
    }
  } catch (err) {
    // Handle DB outage safely without crashing /sitemap.xml
    console.error("[SITEMAP_DB_FALLBACK]", err instanceof Error ? err.message : "DB error");
  }

  return entries;
}
