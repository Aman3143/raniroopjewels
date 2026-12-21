import React from "react";
import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import {
  listActiveCategories,
  listActiveCollections,
  listPublishedProducts,
} from "@/lib/catalog/service";
import { productListQuerySchema } from "@/lib/validation/catalog";
import { ShopCatalogClient } from "@/components/catalog/ShopCatalogClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shop All Jewellery & Gift Hampers",
  description:
    "Explore Rani Roop Ornaments anti-tarnish fashion jewellery, necklaces, rings, earrings, bracelets, and curated gift hampers across India.",
  alternates: {
    canonical: "/shop",
  },
  openGraph: {
    type: "website",
    title: "Shop All Jewellery & Gift Hampers | Rani Roop Ornaments",
    description:
      "Explore anti-tarnish fashion jewellery, necklaces, rings, earrings, bracelets, and curated gift hampers across India.",
    url: "/shop",
    images: [{ url: "/images/logo-rani-roop.png", alt: "Rani Roop Ornaments" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Shop All Jewellery & Gift Hampers | Rani Roop Ornaments",
    description:
      "Explore anti-tarnish fashion jewellery and curated gift hampers across India.",
    images: ["/images/logo-rani-roop.png"],
  },
};

interface ShopPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function pickString(val: string | string[] | undefined): string | undefined {
  return typeof val === "string" ? val : Array.isArray(val) ? val[0] : undefined;
}

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const raw = await searchParams;
  const parsed = productListQuerySchema.safeParse({
    q: pickString(raw.q),
    category: pickString(raw.category),
    collection: pickString(raw.collection),
    sort: pickString(raw.sort) ?? "featured",
    page: pickString(raw.page) ?? "1",
    limit: "12",
  });

  const query = parsed.success
    ? parsed.data
    : {
        sort: "featured" as const,
        page: 1,
        limit: 12,
      };

  const [catalog, categories, collections] = await Promise.all([
    listPublishedProducts(query),
    listActiveCategories(),
    listActiveCollections(),
  ]);

  return (
    <section className="min-h-[75vh] bg-ivory py-10 sm:py-14">
      <Container>
        <div className="mb-8 border-b border-stone-200 pb-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-champagne">
            Rani Roop Ornaments
          </p>
          <h1 className="font-editorial mt-1.5 text-3xl font-semibold text-obsidian sm:text-5xl">
            All Jewellery &amp; Gifting
          </h1>
          <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-stone-600">
            Discover everyday luxury anti-tarnish jewellery, statement earrings,
            stackable rings, and curated gift hampers with live availability
            across India.
          </p>
        </div>

        <ShopCatalogClient
          products={catalog.products}
          categories={categories}
          collections={collections}
          pagination={catalog.pagination}
          activeFilters={{
            q: query.q ?? "",
            category: query.category ?? "all",
            collection: query.collection ?? "all",
            sort: query.sort,
          }}
        />
      </Container>
    </section>
  );
}
