"use client";

import React from "react";
import { Heart, ShoppingBag } from "lucide-react";
import type { SampleProduct } from "@/data/sample-catalog";
import { useStorefront } from "@/context/StorefrontContext";
import { Button } from "@/components/ui/Button";

export function ProductPreviewActions({ product }: { product: SampleProduct }) {
  const { addToBag, isWishlisted, toggleWishlist } = useStorefront();
  const saved = isWishlisted(product.id);

  return (
    <div className="mt-7 flex flex-col gap-3 sm:flex-row">
      <Button
        type="button"
        variant="primary"
        onClick={() => addToBag(product, true)}
        className="flex-1"
      >
        <ShoppingBag className="h-4 w-4" />
        Add to Preview Bag
      </Button>
      <Button
        type="button"
        variant="outline"
        onClick={() => toggleWishlist(product)}
        aria-pressed={saved}
        className="sm:w-auto"
      >
        <Heart
          className={`h-4 w-4 ${saved ? "fill-rose-gold text-rose-gold" : ""}`}
        />
        {saved ? "Saved" : "Wishlist"}
      </Button>
    </div>
  );
}
