"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import type { SerializedProduct } from "@/lib/catalog/service";
import { LiveProductCard } from "@/components/catalog/LiveProductCard";

interface CategorySummary {
  id: string;
  name: string;
  slug: string;
  productCount: number;
}

interface CollectionSummary {
  id: string;
  name: string;
  slug: string;
  productCount: number;
}

interface ShopCatalogClientProps {
  products: SerializedProduct[];
  categories: CategorySummary[];
  collections: CollectionSummary[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  activeFilters: {
    q: string;
    category: string;
    collection: string;
    sort: string;
  };
}

export function ShopCatalogClient({
  products,
  categories,
  collections,
  pagination,
  activeFilters,
}: ShopCatalogClientProps) {
  const router = useRouter();
  const [searchText, setSearchText] = useState(activeFilters.q);

  const buildUrl = (overrides: Partial<typeof activeFilters & { page: number }>) => {
    const merged = {
      q: overrides.q !== undefined ? overrides.q : activeFilters.q,
      category:
        overrides.category !== undefined
          ? overrides.category
          : activeFilters.category,
      collection:
        overrides.collection !== undefined
          ? overrides.collection
          : activeFilters.collection,
      sort: overrides.sort !== undefined ? overrides.sort : activeFilters.sort,
      page: overrides.page ?? 1,
    };

    const qs = new URLSearchParams();
    if (merged.q.trim()) qs.set("q", merged.q.trim());
    if (merged.category && merged.category !== "all")
      qs.set("category", merged.category);
    if (merged.collection && merged.collection !== "all")
      qs.set("collection", merged.collection);
    if (merged.sort && merged.sort !== "featured") qs.set("sort", merged.sort);
    if (merged.page > 1) qs.set("page", String(merged.page));

    const query = qs.toString();
    return query ? `/shop?${query}` : "/shop";
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(buildUrl({ q: searchText, page: 1 }));
  };

  const hasFilters =
    Boolean(activeFilters.q) ||
    activeFilters.category !== "all" ||
    activeFilters.collection !== "all" ||
    activeFilters.sort !== "featured";

  return (
    <div className="space-y-8">
      {/* Filter Toolbar */}
      <div className="space-y-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Search */}
          <form
            onSubmit={handleSearchSubmit}
            className="flex flex-1 items-center gap-2"
          >
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type="search"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Search necklaces, rings, hampers..."
                className="min-h-[44px] sm:min-h-[36px] w-full rounded-full border border-stone-300 bg-ivory/60 py-2 pl-10 pr-4 text-xs text-obsidian focus:border-champagne focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="min-h-[44px] sm:min-h-[36px] rounded-full bg-obsidian px-4 py-2 text-xs font-semibold text-white hover:bg-tealDeep cursor-pointer"
            >
              Search
            </button>
          </form>

          {/* Collection + Sort */}
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <div className="flex items-center gap-1.5">
              <SlidersHorizontal className="h-3.5 w-3.5 text-champagne" />
              <select
                aria-label="Filter by collection"
                value={activeFilters.collection}
                onChange={(e) =>
                  router.push(
                    buildUrl({ collection: e.target.value, page: 1 })
                  )
                }
                className="min-h-[44px] sm:min-h-[36px] rounded-full border border-stone-300 bg-white px-3.5 py-2 text-xs text-obsidian focus:border-champagne focus:outline-none"
              >
                <option value="all">All Collections</option>
                {collections.map((col) => (
                  <option key={col.id} value={col.slug}>
                    {col.name} ({col.productCount})
                  </option>
                ))}
              </select>
            </div>

            <select
              aria-label="Sort products"
              value={activeFilters.sort}
              onChange={(e) =>
                router.push(buildUrl({ sort: e.target.value, page: 1 }))
              }
              className="min-h-[44px] sm:min-h-[36px] rounded-full border border-stone-300 bg-white px-3.5 py-2 text-xs text-obsidian focus:border-champagne focus:outline-none"
            >
              <option value="featured">Sort: Featured</option>
              <option value="newest">Sort: Newest</option>
              <option value="priceAsc">Price: Low to High</option>
              <option value="priceDesc">Price: High to Low</option>
            </select>

            {hasFilters && (
              <Link
                href="/shop"
                onClick={() => setSearchText("")}
                className="inline-flex items-center gap-1 rounded-full border border-stone-300 px-3 py-2 text-xs font-medium text-stone-600 hover:bg-stone-100"
              >
                <X className="h-3 w-3" />
                Reset
              </Link>
            )}
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-2 border-t border-stone-100 pt-3">
          <Link
            href={buildUrl({ category: "all", page: 1 })}
            className={`inline-flex min-h-[44px] sm:min-h-[32px] items-center rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              activeFilters.category === "all"
                ? "bg-obsidian text-white"
                : "border border-stone-200 bg-ivory/60 text-obsidian hover:border-champagne"
            }`}
          >
            All Categories
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={buildUrl({ category: cat.slug, page: 1 })}
              className={`inline-flex min-h-[44px] sm:min-h-[32px] items-center rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                activeFilters.category.toLowerCase() === cat.slug.toLowerCase()
                  ? "bg-obsidian text-white"
                  : "border border-stone-200 bg-ivory/60 text-obsidian hover:border-champagne"
              }`}
            >
              {cat.name}
            </Link>
          ))}
        </div>
      </div>

      {/* Count summary */}
      <div className="flex items-center justify-between text-xs text-stone-500">
        <p>
          Showing{" "}
          <strong className="text-obsidian">{products.length}</strong> of{" "}
          <strong className="text-obsidian">{pagination.total}</strong>{" "}
          jewellery &amp; gifting designs
        </p>
        {pagination.totalPages > 1 && (
          <p>
            Page {pagination.page} of {pagination.totalPages}
          </p>
        )}
      </div>

      {/* Product Grid */}
      {products.length === 0 ? (
        <div className="rounded-2xl border border-stone-200 bg-white p-12 text-center shadow-sm">
          <p className="font-editorial text-2xl font-semibold text-obsidian">
            No matching designs found
          </p>
          <p className="mt-2 text-xs text-stone-500">
            Try clearing a filter or searching with a different keyword.
          </p>
          <Link
            href="/shop"
            className="mt-5 inline-flex rounded-full bg-obsidian px-5 py-2.5 text-xs font-semibold text-white hover:bg-tealDeep"
          >
            View All Jewellery
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {products.map((product) => (
            <LiveProductCard key={product.id} product={product} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <nav
          aria-label="Catalogue pagination"
          className="flex items-center justify-center gap-2 pt-4"
        >
          {pagination.page > 1 && (
            <Link
              href={buildUrl({ page: pagination.page - 1 })}
              className="rounded-full border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-obsidian hover:border-champagne"
            >
              Previous
            </Link>
          )}
          {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map(
            (p) => (
              <Link
                key={p}
                href={buildUrl({ page: p })}
                className={`rounded-full px-3.5 py-2 text-xs font-semibold ${
                  p === pagination.page
                    ? "bg-obsidian text-white"
                    : "border border-stone-200 bg-white text-obsidian hover:border-champagne"
                }`}
              >
                {p}
              </Link>
            )
          )}
          {pagination.page < pagination.totalPages && (
            <Link
              href={buildUrl({ page: pagination.page + 1 })}
              className="rounded-full border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-obsidian hover:border-champagne"
            >
              Next
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
