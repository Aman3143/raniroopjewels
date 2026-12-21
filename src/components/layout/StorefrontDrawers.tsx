"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Heart,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import { useStorefront } from "@/context/StorefrontContext";
import { SAMPLE_PRODUCTS } from "@/data/sample-catalog";
import { Button } from "@/components/ui/Button";

export function StorefrontDrawers() {
  const {
    bagItems,
    bagCount,
    updateBagQty,
    removeFromBag,
    clearBag,
    wishlist,
    toggleWishlist,
    addToBag,
    isBagOpen,
    setIsBagOpen,
    isWishlistOpen,
    setIsWishlistOpen,
    isSearchOpen,
    setIsSearchOpen,
  } = useStorefront();

  const [query, setQuery] = useState("");

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsBagOpen(false);
        setIsWishlistOpen(false);
        setIsSearchOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [setIsBagOpen, setIsWishlistOpen, setIsSearchOpen]);

  const trimmedQuery = query.trim().toLowerCase();
  const searchResults = trimmedQuery
    ? SAMPLE_PRODUCTS.filter(
        (p) =>
          p.title.toLowerCase().includes(trimmedQuery) ||
          p.categoryName.toLowerCase().includes(trimmedQuery)
      )
    : SAMPLE_PRODUCTS.slice(0, 4);

  return (
    <>
      {/* Shopping Bag Drawer */}
      {isBagOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Shopping bag"
        >
          <div
            className="fixed inset-0 bg-espresso/35 backdrop-blur-[2px]"
            onClick={() => setIsBagOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-ivory shadow-[var(--shadow-drawer)]">
            <div className="flex items-center justify-between border-b border-sand px-6 py-5">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-4 w-4 text-burnished" />
                <h2 className="font-serif text-2xl font-normal text-espresso">
                  Your Bag ({bagCount})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsBagOpen(false)}
                aria-label="Close shopping bag"
                className="p-1.5 text-taupe hover:text-espresso cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-6">
              {bagItems.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <ShoppingBag className="h-10 w-10 stroke-[1.2] text-champagne" />
                  <p className="mt-4 font-serif text-2xl text-espresso">
                    Your bag is currently empty
                  </p>
                  <p className="mt-2 max-w-xs text-sm text-taupe">
                    Explore our sample jewellery and gifting showcase to preview
                    the shopping bag experience.
                  </p>
                  <Button
                    href="/shop"
                    variant="outline"
                    size="sm"
                    className="mt-6"
                    onClick={() => setIsBagOpen(false)}
                  >
                    Explore Catalogue
                  </Button>
                </div>
              ) : (
                <ul className="divide-y divide-sand">
                  {bagItems.map(({ product, quantity }) => (
                    <li key={product.id} className="flex gap-4 py-4 first:pt-0">
                      <Link
                        href={`/products/${product.slug}`}
                        onClick={() => setIsBagOpen(false)}
                        className="relative h-24 w-20 shrink-0 overflow-hidden border border-sand bg-cream"
                      >
                        <Image
                          src={product.image}
                          alt={product.title}
                          fill
                          sizes="80px"
                          className="object-cover"
                        />
                      </Link>
                      <div className="flex flex-1 flex-col justify-between">
                        <div>
                          <p className="text-[10px] uppercase tracking-[0.16em] text-taupe">
                            {product.categoryName}
                          </p>
                          <Link
                            href={`/products/${product.slug}`}
                            onClick={() => setIsBagOpen(false)}
                            className="mt-0.5 block font-serif text-base leading-snug text-espresso hover:text-burnished"
                          >
                            {product.title}
                          </Link>
                          <p className="mt-1 text-xs text-taupe">
                            {product.priceLabel}
                          </p>
                        </div>

                        <div className="mt-3 flex items-center justify-between">
                          <div className="inline-flex items-center border border-sand bg-porcelain">
                            <button
                              type="button"
                              onClick={() => updateBagQty(product.id, -1)}
                              aria-label={`Decrease quantity of ${product.title}`}
                              className="px-2.5 py-1 text-espresso hover:text-burnished cursor-pointer"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="min-w-7 text-center text-xs font-medium text-espresso">
                              {quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateBagQty(product.id, 1)}
                              aria-label={`Increase quantity of ${product.title}`}
                              className="px-2.5 py-1 text-espresso hover:text-burnished cursor-pointer"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeFromBag(product.id)}
                            aria-label={`Remove ${product.title}`}
                            className="p-1 text-taupe transition-colors hover:text-terracotta cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {bagItems.length > 0 && (
              <div className="border-t border-sand bg-cream/70 px-6 py-5">
                <div className="flex items-center justify-between text-xs uppercase tracking-[0.14em] text-taupe">
                  <span>Estimated Subtotal</span>
                  <span className="font-medium text-espresso">
                    Pricing TBD (Phase 1 Preview)
                  </span>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-taupe">
                  Online checkout and verified Indian payment gateway integration
                  (UPI, Cards, NetBanking) will be activated in Phase 4 once final
                  pricing and shipping policies are confirmed.
                </p>
                <div className="mt-4 flex flex-col gap-2.5">
                  <Button
                    href="/custom-hampers"
                    variant="primary"
                    className="w-full"
                    onClick={() => setIsBagOpen(false)}
                  >
                    Enquire for Custom Gifting
                  </Button>
                  <button
                    type="button"
                    onClick={clearBag}
                    className="py-1 text-center text-[11px] uppercase tracking-[0.16em] text-taupe hover:text-terracotta cursor-pointer"
                  >
                    Clear Preview Bag
                  </button>
                </div>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Wishlist Drawer */}
      {isWishlistOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Saved wishlist"
        >
          <div
            className="fixed inset-0 bg-espresso/35 backdrop-blur-[2px]"
            onClick={() => setIsWishlistOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-ivory shadow-[var(--shadow-drawer)]">
            <div className="flex items-center justify-between border-b border-sand px-6 py-5">
              <div className="flex items-center gap-2.5">
                <Heart className="h-4 w-4 text-rose-gold" />
                <h2 className="font-serif text-2xl font-normal text-espresso">
                  Wishlist ({wishlist.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsWishlistOpen(false)}
                aria-label="Close wishlist"
                className="p-1.5 text-taupe hover:text-espresso cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-6">
              {wishlist.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <Heart className="h-10 w-10 stroke-[1.2] text-rose-gold" />
                  <p className="mt-4 font-serif text-2xl text-espresso">
                    No saved pieces yet
                  </p>
                  <p className="mt-2 max-w-xs text-sm text-taupe">
                    Tap the heart icon on any jewellery or gift piece to curate
                    your personal wishlist.
                  </p>
                  <Button
                    href="/shop"
                    variant="outline"
                    size="sm"
                    className="mt-6"
                    onClick={() => setIsWishlistOpen(false)}
                  >
                    Browse Sample Pieces
                  </Button>
                </div>
              ) : (
                <ul className="divide-y divide-sand">
                  {wishlist.map((product) => (
                    <li key={product.id} className="flex gap-4 py-4 first:pt-0">
                      <Link
                        href={`/products/${product.slug}`}
                        onClick={() => setIsWishlistOpen(false)}
                        className="relative h-24 w-20 shrink-0 overflow-hidden border border-sand bg-cream"
                      >
                        <Image
                          src={product.image}
                          alt={product.title}
                          fill
                          sizes="80px"
                          className="object-cover"
                        />
                      </Link>
                      <div className="flex flex-1 flex-col justify-between">
                        <div>
                          <p className="text-[10px] uppercase tracking-[0.16em] text-taupe">
                            {product.categoryName}
                          </p>
                          <Link
                            href={`/products/${product.slug}`}
                            onClick={() => setIsWishlistOpen(false)}
                            className="mt-0.5 block font-serif text-base leading-snug text-espresso hover:text-burnished"
                          >
                            {product.title}
                          </Link>
                          <p className="mt-1 text-xs text-taupe">
                            {product.priceLabel}
                          </p>
                        </div>

                        <div className="mt-3 flex items-center gap-4">
                          <button
                            type="button"
                            onClick={() => addToBag(product, true)}
                            className="border-b border-champagne pb-0.5 text-[11px] font-medium uppercase tracking-[0.14em] text-espresso hover:border-burnished hover:text-burnished cursor-pointer"
                          >
                            Move to Bag
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleWishlist(product)}
                            className="text-[11px] uppercase tracking-[0.14em] text-taupe hover:text-terracotta cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Search Overlay */}
      {isSearchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24"
          role="dialog"
          aria-modal="true"
          aria-label="Search Rani Roop Jewels"
        >
          <div
            className="fixed inset-0 bg-espresso/40 backdrop-blur-[2px]"
            onClick={() => setIsSearchOpen(false)}
          />
          <div className="relative z-10 mx-4 w-full max-w-2xl border border-sand bg-ivory p-6 shadow-2xl">
            <div className="flex items-center gap-3 border-b border-sand pb-3">
              <Search className="h-4 w-4 text-burnished" />
              <input
                type="search"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search sample necklaces, rings, earrings, hampers..."
                aria-label="Search sample catalogue"
                className="w-full bg-transparent text-sm text-espresso placeholder:text-taupe/70 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setIsSearchOpen(false)}
                aria-label="Close search"
                className="p-1 text-taupe hover:text-espresso cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5">
              <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-burnished">
                {trimmedQuery
                  ? `Sample Matches (${searchResults.length})`
                  : "Featured Sample Pieces"}
              </p>

              {searchResults.length === 0 ? (
                <p className="py-8 text-center text-sm text-taupe">
                  No sample items match &ldquo;{query}&rdquo;. Try searching for
                  necklaces, rings, hoops, or hampers.
                </p>
              ) : (
                <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {searchResults.map((product) => (
                    <li key={product.id}>
                      <Link
                        href={`/products/${product.slug}`}
                        onClick={() => setIsSearchOpen(false)}
                        className="flex items-center gap-3 border border-sand/70 bg-porcelain p-2.5 transition-colors hover:border-champagne"
                      >
                        <div className="relative h-14 w-12 shrink-0 overflow-hidden bg-cream">
                          <Image
                            src={product.image}
                            alt={product.title}
                            fill
                            sizes="48px"
                            className="object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-serif text-base text-espresso">
                            {product.title}
                          </p>
                          <p className="text-[11px] text-taupe">
                            {product.categoryName}
                          </p>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
