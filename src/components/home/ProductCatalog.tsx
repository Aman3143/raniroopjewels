"use client";

import React from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Eye, Heart, SearchX, Star } from "lucide-react";
import {
  ALL_FILTER_CATS,
  FINISH_COLORS,
  formatINR,
} from "@/data/catalog";
import {
  useStore,
  type PriceFilter,
  type SortOption,
} from "@/context/StoreContext";

export function ProductCatalog() {
  const {
    category,
    setCategory,
    collection,
    priceFilter,
    setPriceFilter,
    sortBy,
    setSortBy,
    search,
    filteredProducts,
    isLoadingProducts,
    pagination,
    setPage,
    resetFilters,
    addToCart,
    isWishlisted,
    toggleWishlist,
    openQuickView,
  } = useStore();

  const hasFilter =
    category !== "all" ||
    collection !== "all" ||
    priceFilter !== "all" ||
    search.trim() !== "";

  return (
    <section id="catalogSection" className="bg-ivory py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-champagne">
              Most Loved Designs
            </p>
            <h2 className="font-editorial text-3xl font-semibold text-obsidian sm:text-4xl">
              Trending Bestsellers
            </h2>
            <p className="mt-1 text-xs text-stone-500">
              {isLoadingProducts
                ? "Loading live catalogue..."
                : `Showing ${filteredProducts.length} of ${pagination.total} ${
                    pagination.total === 1 ? "design" : "designs"
                  }${category !== "all" ? ` in ${category}` : ""}${
                    collection !== "all" ? ` (${collection})` : ""
                  }`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Filter by price"
              value={priceFilter}
              onChange={(e) => setPriceFilter(e.target.value as PriceFilter)}
              className="rounded-full border border-stone-200 bg-white px-3.5 py-2 text-xs font-medium text-obsidian focus:ring-2 focus:ring-champagne/40 focus:outline-none"
            >
              <option value="all">All Prices</option>
              <option value="under249">Under ₹249</option>
              <option value="250to499">₹250 – ₹499</option>
              <option value="500plus">₹500 &amp; Above</option>
            </select>

            <select
              aria-label="Sort products"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="rounded-full border border-stone-200 bg-white px-3.5 py-2 text-xs font-medium text-obsidian focus:ring-2 focus:ring-champagne/40 focus:outline-none"
            >
              <option value="featured">Sort: Featured</option>
              <option value="newest">Sort: Newest</option>
              <option value="priceAsc">Price: Low to High</option>
              <option value="priceDesc">Price: High to Low</option>
            </select>

            {hasFilter && (
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-full bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="no-scrollbar mb-5 flex items-center gap-2 overflow-x-auto pb-3">
          {ALL_FILTER_CATS.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-medium transition cursor-pointer ${
                  active
                    ? "border-obsidian bg-obsidian text-white shadow-sm"
                    : "border-stone-200 bg-white text-stone-700 hover:border-champagne hover:text-obsidian"
                }`}
              >
                {cat === "all" ? "All Designs" : cat}
              </button>
            );
          })}
        </div>

        {/* Product Grid or Empty State */}
        {!isLoadingProducts && filteredProducts.length === 0 ? (
          <div className="rounded-3xl border border-stone-200 bg-white py-16 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-ivory">
              <SearchX className="h-6 w-6 text-stone-400" />
            </div>
            <h3 className="font-editorial text-2xl font-semibold text-obsidian">
              No matching designs
            </h3>
            <p className="mt-1 text-sm text-stone-500">
              Try clearing your search or choosing another category.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 rounded-full bg-obsidian px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-tealDeep cursor-pointer"
            >
              Show All Designs
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {filteredProducts.map((p) => {
                const off =
                  p.mrp > p.price
                    ? Math.round(((p.mrp - p.price) / p.mrp) * 100)
                    : 0;
                const wished = isWishlisted(p.id);

                return (
                  <article
                    key={p.id}
                    className="card-lift group flex flex-col overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-sm"
                  >
                    <div className="relative aspect-square overflow-hidden bg-obsidian/5">
                      <button
                        type="button"
                        onClick={() => openQuickView(p.id)}
                        aria-label={`Quick view ${p.name}`}
                        className="block h-full w-full cursor-pointer"
                      >
                        <Image
                          src={p.img}
                          alt={p.name}
                          fill
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                          className="img-zoom object-cover"
                        />
                      </button>

                      <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-obsidian/85 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-champagneLight backdrop-blur-sm">
                        {p.badge}
                      </span>

                      <button
                        type="button"
                        onClick={() => toggleWishlist(p.id)}
                        aria-label={
                          wished
                            ? `Remove ${p.name} from wishlist`
                            : `Save ${p.name} to wishlist`
                        }
                        aria-pressed={wished}
                        className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 shadow transition hover:bg-white cursor-pointer"
                      >
                        <Heart
                          className={`h-4 w-4 ${
                            wished
                              ? "fill-rose-500 text-rose-500"
                              : "text-stone-600"
                          }`}
                        />
                      </button>

                      <span className="pointer-events-none absolute bottom-2.5 left-2.5 flex items-center gap-1 rounded-md bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-obsidian shadow-sm">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        {p.rating} ({p.reviews})
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col p-4">
                      <div className="mb-1 flex items-center justify-between text-[10px] font-medium text-stone-400">
                        <span className="uppercase tracking-wider">
                          {p.category}
                        </span>
                        <span className="text-emerald-700">{p.shipsText}</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => openQuickView(p.id)}
                        className="line-clamp-2 min-h-[2.5rem] text-left text-sm font-medium text-obsidian transition hover:text-champagne cursor-pointer"
                      >
                        {p.name}
                      </button>

                      <div className="mt-2 flex items-center gap-1.5">
                        {p.finishes.map((f) => (
                          <span
                            key={f}
                            title={f}
                            className="h-3 w-3 rounded-full border border-stone-300"
                            style={{ background: FINISH_COLORS[f] || "#D4AF37" }}
                          />
                        ))}
                        <span className="ml-1 text-[10px] text-stone-400">
                          {p.finishes[0]}
                        </span>
                      </div>

                      <div className="mt-3 flex items-baseline gap-2">
                        <span className="text-lg font-bold text-obsidian">
                          {formatINR(p.price)}
                        </span>
                        {p.mrp > p.price && (
                          <span className="text-xs text-stone-400 line-through">
                            {formatINR(p.mrp)}
                          </span>
                        )}
                        {off > 0 && (
                          <span className="text-[10px] font-bold text-emerald-700">
                            {off}% OFF
                          </span>
                        )}
                      </div>

                      <div className="mt-auto flex gap-2 pt-3.5">
                        <button
                          type="button"
                          onClick={() =>
                            addToCart(p, p.finishes[0], false, "", false)
                          }
                          className="flex-1 rounded-full bg-obsidian py-2.5 text-xs font-semibold text-white transition hover:bg-tealDeep cursor-pointer"
                        >
                          Add to Bag
                        </button>
                        <button
                          type="button"
                          onClick={() => openQuickView(p.id)}
                          aria-label={`Quick view ${p.name}`}
                          className="rounded-full border border-stone-200 px-3 py-2.5 text-stone-700 transition hover:bg-stone-100 cursor-pointer"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Clean Pagination Controls */}
            {pagination.totalPages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage(pagination.page - 1)}
                  className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-white px-4 py-2 text-xs font-semibold text-obsidian transition hover:border-champagne disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Previous
                </button>
                <span className="text-xs font-medium text-stone-600">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setPage(pagination.page + 1)}
                  className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-white px-4 py-2 text-xs font-semibold text-obsidian transition hover:border-champagne disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
