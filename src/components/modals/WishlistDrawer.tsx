"use client";

import React, { useEffect } from "react";
import Image from "next/image";
import { Heart, X } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatINR } from "@/data/catalog";

export function WishlistDrawer() {
  const {
    currentUser,
    wishlistProducts,
    isWishlistOpen,
    setIsWishlistOpen,
    addToCart,
    toggleWishlist,
  } = useStore();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsWishlistOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [setIsWishlistOpen]);

  if (!isWishlistOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Saved wishlist"
    >
      <div
        onClick={() => setIsWishlistOpen(false)}
        className="absolute inset-0 bg-obsidian/55 backdrop-blur-[2px]"
      />
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <Heart className="h-5 w-5 text-rose-500" />
            <h2 className="font-editorial text-2xl font-semibold text-obsidian">
              Wishlist
            </h2>
            <span className="rounded-full bg-ivory px-2 py-0.5 text-xs font-medium text-stone-600">
              {wishlistProducts.length}{" "}
              {wishlistProducts.length === 1 ? "item" : "items"}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setIsWishlistOpen(false)}
            aria-label="Close wishlist"
            className="rounded-full p-1.5 text-stone-500 hover:bg-stone-100 hover:text-obsidian cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!currentUser && (
          <div className="border-b border-stone-200 bg-ivory px-5 py-2.5 text-[11px] text-stone-600">
            Saved on this browser. Sign in to sync your wishlist across devices.
          </div>
        )}

        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {wishlistProducts.length === 0 ? (
            <div className="py-12 text-center">
              <p className="font-editorial text-2xl font-semibold text-obsidian">
                No saved items yet
              </p>
              <p className="mt-1 text-xs text-stone-500">
                Tap the heart on any design to save it for later.
              </p>
            </div>
          ) : (
            wishlistProducts.map((p) => (
              <div
                key={p.id}
                className="flex gap-3 rounded-2xl border border-stone-200/80 bg-ivory/70 p-3"
              >
                <div className="relative h-[72px] w-[72px] shrink-0 overflow-hidden rounded-xl bg-obsidian/5">
                  <Image
                    src={p.img}
                    alt={p.name}
                    fill
                    sizes="72px"
                    className="object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="line-clamp-1 text-xs font-semibold text-obsidian">
                    {p.name}
                  </h4>
                  <p className="mt-1 text-xs font-bold text-obsidian">
                    {formatINR(p.price)}
                  </p>
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await addToCart(p, p.finishes[0], false, "", false);
                        await toggleWishlist(p.id);
                      }}
                      className="rounded-full bg-obsidian px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-tealDeep cursor-pointer"
                    >
                      Move to Bag
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleWishlist(p.id)}
                      className="rounded-full border border-stone-300 px-2.5 py-1.5 text-[11px] text-stone-600 hover:text-rose-600 cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
