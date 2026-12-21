import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import {
  getActiveCollectionOrCategoryBySlug,
  listPublishedProducts,
} from "@/lib/catalog/service";
import { buildCollectionMetadata } from "@/lib/seo";
import { LiveProductCard } from "@/components/catalog/LiveProductCard";

export const dynamic = "force-dynamic";

interface CollectionPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function pickString(val: string | string[] | undefined): string | undefined {
  return typeof val === "string" ? val : Array.isArray(val) ? val[0] : undefined;
}

const VALID_SORTS = new Set(["featured", "newest", "priceAsc", "priceDesc"]);

export async function generateMetadata({
  params,
}: CollectionPageProps): Promise<Metadata> {
  const { slug } = await params;
  return buildCollectionMetadata(slug);
}

export default async function CollectionPage({
  params,
  searchParams,
}: CollectionPageProps) {
  const { slug } = await params;
  const raw = await searchParams;

  const entry = await getActiveCollectionOrCategoryBySlug(slug);
  if (!entry) {
    notFound();
  }

  const rawSort = pickString(raw.sort) ?? "featured";
  const sort = (VALID_SORTS.has(rawSort) ? rawSort : "featured") as
    | "featured"
    | "newest"
    | "priceAsc"
    | "priceDesc";
  const rawPage = Number(pickString(raw.page) ?? "1");
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;

  const catalog = await listPublishedProducts({
    ...(entry.kind === "collection"
      ? { collection: entry.slug }
      : { category: entry.slug }),
    sort,
    page,
    limit: 12,
  });

  const buildPageUrl = (nextSort: string, nextPage: number) => {
    const qs = new URLSearchParams();
    if (nextSort !== "featured") qs.set("sort", nextSort);
    if (nextPage > 1) qs.set("page", String(nextPage));
    const q = qs.toString();
    return q ? `/collections/${entry.slug}?${q}` : `/collections/${entry.slug}`;
  };

  return (
    <section className="min-h-[75vh] bg-ivory py-10 sm:py-14">
      <Container>
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="text-xs text-stone-500">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link href="/" className="hover:text-obsidian">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link href="/shop" className="hover:text-obsidian">
                Shop
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li className="font-medium text-obsidian">{entry.name}</li>
          </ol>
        </nav>

        <div className="mt-5 flex flex-wrap items-end justify-between gap-4 border-b border-stone-200 pb-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-champagne">
              {entry.kind === "collection" ? "Curated Collection" : "Category"}
            </p>
            <h1 className="font-editorial mt-1.5 text-3xl font-semibold text-obsidian sm:text-5xl">
              {entry.name}
            </h1>
            {entry.description && (
              <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-stone-600">
                {entry.description}
              </p>
            )}
          </div>

          {/* Sort Controls */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {[
              { id: "featured", label: "Featured" },
              { id: "newest", label: "Newest" },
              { id: "priceAsc", label: "Price: Low-High" },
              { id: "priceDesc", label: "Price: High-Low" },
            ].map((opt) => (
              <Link
                key={opt.id}
                href={buildPageUrl(opt.id, 1)}
                className={`rounded-full px-3.5 py-1.5 font-semibold transition ${
                  sort === opt.id
                    ? "bg-obsidian text-white"
                    : "border border-stone-200 bg-white text-obsidian hover:border-champagne"
                }`}
              >
                {opt.label}
              </Link>
            ))}
          </div>
        </div>

        <p className="mt-6 text-xs text-stone-500">
          Showing{" "}
          <strong className="text-obsidian">{catalog.products.length}</strong>{" "}
          of{" "}
          <strong className="text-obsidian">{catalog.pagination.total}</strong>{" "}
          design(s)
        </p>

        {catalog.products.length > 0 ? (
          <div className="mt-6 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {catalog.products.map((product) => (
              <LiveProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="mt-8 rounded-2xl border border-stone-200 bg-white p-12 text-center shadow-sm">
            <p className="font-editorial text-2xl font-semibold text-obsidian">
              No active products in this{" "}
              {entry.kind === "collection" ? "collection" : "category"} yet
            </p>
            <Link
              href="/shop"
              className="mt-5 inline-flex rounded-full bg-obsidian px-5 py-2.5 text-xs font-semibold text-white hover:bg-tealDeep"
            >
              Explore All Jewellery
            </Link>
          </div>
        )}

        {catalog.pagination.totalPages > 1 && (
          <nav
            aria-label="Collection pagination"
            className="mt-10 flex items-center justify-center gap-2"
          >
            {catalog.pagination.page > 1 && (
              <Link
                href={buildPageUrl(sort, catalog.pagination.page - 1)}
                className="rounded-full border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-obsidian hover:border-champagne"
              >
                Previous
              </Link>
            )}
            <span className="px-3 text-xs text-stone-600">
              Page {catalog.pagination.page} of {catalog.pagination.totalPages}
            </span>
            {catalog.pagination.page < catalog.pagination.totalPages && (
              <Link
                href={buildPageUrl(sort, catalog.pagination.page + 1)}
                className="rounded-full border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-obsidian hover:border-champagne"
              >
                Next
              </Link>
            )}
          </nav>
        )}
      </Container>
    </section>
  );
}
