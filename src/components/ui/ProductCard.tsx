"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { Heart, ShoppingBag } from "lucide-react";
import type { SampleProduct } from "@/data/sample-catalog";
import { useStorefront } from "@/context/StorefrontContext";

interface ProductCardProps {
  product: SampleProduct;
}

export function ProductCard({ product }: ProductCardProps) {
  const { isWishlisted, toggleWishlist, addToBag } = useStorefront();
  const saved = isWishlisted(product.id);

  return (
    <article className="group flex flex-col">
      {/* 4:5 Portrait Photography Frame */}
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl border border-sand/80 bg-espresso shadow-[0_10px_28px_-10px_rgba(35,31,29,0.12)] transition-all duration-300 group-hover:border-champagne/75 group-hover:shadow-[0_18px_38px_-12px_rgba(35,31,29,0.2)]">
        <Link
          href={`/products/${product.slug}`}
          className="block h-full w-full"
          aria-label={`View ${product.title}`}
        >
          <Image
            src={product.image}
            alt={product.title}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.035]"
          />
        </Link>

        {/* Minimalist Corner Badge */}
        {product.badge && (
          <span className="pointer-events-none absolute top-3 left-3 border border-sand/90 bg-ivory/92 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-espresso backdrop-blur-xs">
            {product.badge}
          </span>
        )}

        {/* Wishlist Toggle Button */}
        <button
          type="button"
          onClick={() => toggleWishlist(product)}
          aria-label={saved ? `Remove ${product.title} from wishlist` : `Save ${product.title} to wishlist`}
          aria-pressed={saved}
          className={`absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full border transition-all duration-200 cursor-pointer ${
            saved
              ? "border-rose-gold bg-porcelain text-rose-gold"
              : "border-sand/80 bg-ivory/90 text-espresso/80 hover:border-champagne hover:text-burnished"
          }`}
        >
          <Heart className={`h-4 w-4 ${saved ? "fill-rose-gold text-rose-gold" : ""}`} />
        </button>

        {/* Refined Hover / Touch Quick Add Bar */}
        <div className="absolute inset-x-3 bottom-3 translate-y-1 opacity-95 transition-all duration-200 sm:translate-y-2 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100">
          <button
            type="button"
            onClick={() => addToBag(product, true)}
            className="flex w-full items-center justify-center gap-2 border border-espresso/15 bg-ivory/95 px-3 py-2.5 text-[11px] font-medium uppercase tracking-[0.16em] text-espresso backdrop-blur-xs transition-colors hover:border-espresso hover:bg-espresso hover:text-ivory cursor-pointer"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            Add to Bag
          </button>
        </div>
      </div>

      {/* Uncluttered Metadata Below Image */}
      <div className="mt-3.5 flex flex-1 flex-col">
        <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-taupe">
          {product.categoryName}
        </p>
        <h3 className="mt-1 font-serif text-lg leading-snug font-normal text-espresso transition-colors group-hover:text-burnished">
          <Link href={`/products/${product.slug}`}>{product.title}</Link>
        </h3>
        <p className="mt-1.5 text-xs tracking-wide text-taupe">
          {product.priceLabel}
        </p>
      </div>
    </article>
  );
}
