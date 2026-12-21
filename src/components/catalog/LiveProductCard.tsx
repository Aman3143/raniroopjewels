"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { Heart, ShoppingBag } from "lucide-react";
import type { SerializedProduct } from "@/lib/catalog/service";
import { useStore, type StoreProduct } from "@/context/StoreContext";

const FALLBACK_IMAGE = "/images/rr/img_8.jpg";

export function toStoreProduct(p: SerializedProduct): StoreProduct {
  return {
    id: p.id,
    slug: p.slug,
    name: p.title,
    category: p.category.name,
    categorySlug: p.category.slug,
    price: p.priceINR,
    mrp: p.compareAtPriceINR ?? p.priceINR,
    rating: 4.9,
    reviews: 24,
    badge: p.isAntiTarnish ? "Anti-Tarnish" : p.isFeatured ? "Bestseller" : "",
    shipsText: "Ships across India",
    img: p.primaryImage?.url ?? p.images[0]?.url ?? FALLBACK_IMAGE,
    finishes:
      p.variants.length > 0 ? p.variants.map((v) => v.name) : ["Standard"],
    variants: p.variants.map((v) => ({
      id: v.id,
      sku: v.sku,
      name: v.name,
      priceINR: v.priceINR,
      compareAtPriceINR: v.compareAtPriceINR,
      stockQty: v.stockQty,
      inStock: v.inStock,
      isDefault: v.isDefault,
    })),
    desc: p.shortDescription ?? p.description ?? "",
    specifications: p.specifications,
    isAntiTarnish: p.isAntiTarnish,
  };
}

interface LiveProductCardProps {
  product: SerializedProduct;
}

export function LiveProductCard({ product }: LiveProductCardProps) {
  const { addToCart, isWishlisted, toggleWishlist } = useStore();
  const wishlisted = isWishlisted(product.id);
  const imgUrl =
    product.primaryImage?.url ?? product.images[0]?.url ?? FALLBACK_IMAGE;
  const imgAlt = product.primaryImage?.altText ?? product.title;

  const totalStock = product.variants.reduce((sum, v) => sum + v.stockQty, 0);
  const inStock = totalStock > 0;
  const hasDiscount =
    product.compareAtPriceINR !== null &&
    product.compareAtPriceINR > product.priceINR;
  const discountPct = hasDiscount
    ? Math.round(
        ((product.compareAtPriceINR! - product.priceINR) /
          product.compareAtPriceINR!) *
          100
      )
    : 0;

  const handleQuickAdd = async () => {
    if (!inStock) return;
    const storeProduct = toStoreProduct(product);
    const defaultFinish =
      product.defaultVariant?.name ?? storeProduct.finishes[0];
    await addToCart(storeProduct, defaultFinish, false, "", true);
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-sm transition hover:shadow-md">
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-obsidian">
        <Link href={`/products/${product.slug}`} className="block h-full w-full">
          <Image
            src={imgUrl}
            alt={imgAlt}
            fill
            quality={78}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover transition duration-500 group-hover:scale-105"
          />
        </Link>

        {/* Top-left badges */}
        <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-col gap-1">
          {discountPct > 0 && (
            <span className="rounded-full bg-obsidian/90 px-2.5 py-0.5 text-[10px] font-semibold text-champagneLight">
              {discountPct}% OFF
            </span>
          )}
          {product.isAntiTarnish && (
            <span className="rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-semibold text-obsidian shadow-sm">
              Anti-Tarnish
            </span>
          )}
        </div>

        {/* Wishlist button */}
        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={
            wishlisted ? "Remove from wishlist" : "Add to wishlist"
          }
          className="absolute right-2 top-2 flex h-11 w-11 sm:right-2.5 sm:top-2.5 sm:h-8 sm:w-8 items-center justify-center rounded-full bg-white/90 text-obsidian shadow-sm transition hover:bg-white cursor-pointer"
        >
          <Heart
            className={`h-4 w-4 ${
              wishlisted ? "fill-rose-500 text-rose-500" : "text-obsidian"
            }`}
          />
        </button>

        {!inStock && (
          <div className="absolute inset-x-0 bottom-0 bg-obsidian/80 py-1.5 text-center text-[10px] font-semibold uppercase tracking-widest text-white">
            Out of Stock
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-champagne">
          {product.category.name}
        </p>
        <Link
          href={`/products/${product.slug}`}
          className="mt-1 line-clamp-2 font-editorial text-lg font-semibold leading-snug text-obsidian hover:text-champagne"
        >
          {product.title}
        </Link>

        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-sm font-bold text-obsidian">
            ₹{product.priceINR.toLocaleString("en-IN")}
          </span>
          {hasDiscount && (
            <span className="text-xs text-stone-400 line-through">
              ₹{product.compareAtPriceINR!.toLocaleString("en-IN")}
            </span>
          )}
        </div>

        <p className="mt-1 text-[11px] text-stone-500">
          {inStock
            ? totalStock <= 5
              ? `Only ${totalStock} left in stock`
              : "In Stock"
            : "Currently unavailable"}
        </p>

        <div className="mt-auto pt-3">
          <button
            type="button"
            disabled={!inStock}
            onClick={handleQuickAdd}
            className="inline-flex min-h-[44px] sm:min-h-[36px] w-full items-center justify-center gap-1.5 rounded-full bg-obsidian px-3 py-2 text-xs font-semibold text-white transition hover:bg-tealDeep disabled:cursor-not-allowed disabled:bg-stone-300 cursor-pointer"
          >
            <ShoppingBag className="h-3.5 w-3.5 text-champagneLight" />
            {inStock ? "Add to Bag" : "Out of Stock"}
          </button>
        </div>
      </div>
    </article>
  );
}
