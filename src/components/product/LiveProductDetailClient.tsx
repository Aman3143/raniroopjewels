"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  CheckCircle2,
  Gift,
  Heart,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
} from "lucide-react";
import type { SerializedProduct } from "@/lib/catalog/service";
import { useStore } from "@/context/StoreContext";
import { toStoreProduct } from "@/components/catalog/LiveProductCard";

const FALLBACK_IMAGE = "/images/rr/img_8.jpg";

const SPEC_LABEL_MAP: Record<string, string> = {
  shipsText: "Dispatch & Delivery",
  finishes: "Available Finishes",
  material: "Material",
  plating: "Plating",
  goldPlating: "Gold Plating",
  stoneType: "Stone Type",
  stone: "Stone",
  weight: "Weight",
  colour: "Colour",
  color: "Colour",
  size: "Size",
  occasion: "Occasion",
  badge: "Highlight",
  care: "Care",
};

const HIDDEN_SPEC_KEYS = new Set(["rating", "reviews"]);

function formatSpecLabel(rawKey: string): string {
  if (SPEC_LABEL_MAP[rawKey]) return SPEC_LABEL_MAP[rawKey];
  return rawKey
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatSpecValue(value: unknown): string {
  if (Array.isArray(value)) {
    return value.map((v) => String(v).trim()).filter(Boolean).join(", ");
  }
  return String(value).replace(/,(?=\S)/g, ", ");
}

interface LiveProductDetailClientProps {
  product: SerializedProduct;
}

export function LiveProductDetailClient({
  product,
}: LiveProductDetailClientProps) {
  const { addToCart, isWishlisted, toggleWishlist } = useStore();

  const initialVariant =
    product.defaultVariant ?? product.variants[0] ?? null;
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    initialVariant?.id ?? ""
  );
  const [activeImageUrl, setActiveImageUrl] = useState<string>(
    product.primaryImage?.url ?? product.images[0]?.url ?? FALLBACK_IMAGE
  );
  const [giftWrap, setGiftWrap] = useState(false);
  const [adding, setAdding] = useState(false);

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? initialVariant;

  const priceINR = selectedVariant?.priceINR ?? product.priceINR;
  const compareAtPriceINR =
    selectedVariant?.compareAtPriceINR ?? product.compareAtPriceINR;
  const hasDiscount =
    compareAtPriceINR !== null && compareAtPriceINR > priceINR;
  const discountPct = hasDiscount
    ? Math.round(((compareAtPriceINR! - priceINR) / compareAtPriceINR!) * 100)
    : 0;

  const stockQty = selectedVariant?.stockQty ?? 0;
  const inStock = stockQty > 0;
  const wishlisted = isWishlisted(product.id);

  const gallery =
    product.images.length > 0
      ? product.images
      : [
          {
            id: "fallback",
            url: FALLBACK_IMAGE,
            altText: product.title,
            sortOrder: 0,
            isPrimary: true,
            variantId: null,
          },
        ];

  const handleAddToBag = async () => {
    if (!inStock || !selectedVariant) return;
    setAdding(true);
    try {
      await addToCart(
        toStoreProduct(product),
        selectedVariant.name,
        giftWrap,
        "",
        true
      );
    } finally {
      setAdding(false);
    }
  };

  const specEntries = product.specifications
    ? Object.entries(product.specifications)
        .filter(
          ([key, val]) =>
            !HIDDEN_SPEC_KEYS.has(key) &&
            val !== null &&
            val !== undefined &&
            String(val).trim() !== ""
        )
        .map(([key, val]) => ({
          key,
          label: formatSpecLabel(key),
          value: formatSpecValue(val),
        }))
    : [];

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
      {/* Left: Image Gallery */}
      <div className="space-y-4 lg:col-span-6">
        <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl border border-stone-200 bg-obsidian shadow-sm">
          <Image
            src={activeImageUrl}
            alt={product.title}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 48vw"
            className="object-cover"
          />
          {discountPct > 0 && (
            <span className="absolute left-4 top-4 rounded-full bg-obsidian/90 px-3 py-1 text-xs font-semibold text-champagneLight">
              Save {discountPct}%
            </span>
          )}
        </div>

        {gallery.length > 1 && (
          <div className="grid grid-cols-4 gap-3 sm:grid-cols-5">
            {gallery.map((img) => (
              <button
                key={img.id}
                type="button"
                onClick={() => setActiveImageUrl(img.url)}
                className={`relative aspect-square overflow-hidden rounded-xl border-2 transition cursor-pointer ${
                  activeImageUrl === img.url
                    ? "border-champagne"
                    : "border-stone-200 hover:border-stone-400"
                }`}
              >
                <Image
                  src={img.url}
                  alt={img.altText ?? product.title}
                  fill
                  sizes="100px"
                  className="object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Right: Product Info, Variants & Actions */}
      <div className="space-y-6 lg:col-span-6">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/collections/${product.category.slug}`}
              className="text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne hover:underline"
            >
              {product.category.name}
            </Link>
            {product.isAntiTarnish && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-semibold text-amber-800 border border-amber-200">
                <Sparkles className="h-3 w-3" />
                Anti-Tarnish
              </span>
            )}
          </div>

          <h1 className="font-editorial mt-2 text-3xl font-semibold text-obsidian sm:text-4xl">
            {product.title}
          </h1>

          {selectedVariant && (
            <p className="mt-1 text-xs text-stone-400">
              SKU: {selectedVariant.sku}
            </p>
          )}
        </div>

        {/* Live Pricing */}
        <div className="flex flex-wrap items-baseline gap-3 border-y border-stone-200 py-4">
          <span className="text-3xl font-bold text-obsidian">
            ₹{priceINR.toLocaleString("en-IN")}
          </span>
          {hasDiscount && (
            <>
              <span className="text-base text-stone-400 line-through">
                ₹{compareAtPriceINR!.toLocaleString("en-IN")}
              </span>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                {discountPct}% OFF
              </span>
            </>
          )}
          <span className="ml-auto text-xs font-semibold">
            {inStock ? (
              <span className="inline-flex items-center gap-1 text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {stockQty <= 5 ? `Only ${stockQty} left` : "In Stock"}
              </span>
            ) : (
              <span className="text-rose-600">Out of Stock</span>
            )}
          </span>
        </div>

        {/* Description */}
        {(product.description || product.shortDescription) && (
          <p className="text-sm leading-relaxed text-stone-600">
            {product.description ?? product.shortDescription}
          </p>
        )}

        {/* Variant Selector */}
        {product.variants.length > 0 && (
          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-obsidian">
              Select Finish / Variant:{" "}
              <span className="font-normal text-stone-600">
                {selectedVariant?.name}
              </span>
            </p>
            <div className="flex flex-wrap gap-2">
              {product.variants.map((variant) => {
                const isSelected = variant.id === selectedVariant?.id;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() => setSelectedVariantId(variant.id)}
                    className={`min-h-[44px] sm:min-h-[36px] rounded-full border px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                      isSelected
                        ? "border-obsidian bg-obsidian text-white"
                        : variant.inStock
                        ? "border-stone-300 bg-white text-obsidian hover:border-champagne"
                        : "border-stone-200 bg-stone-100 text-stone-400 line-through"
                    }`}
                  >
                    {variant.name} — ₹{variant.priceINR.toLocaleString("en-IN")}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Optional Signature Gift Wrap */}
        <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-stone-200 bg-white px-4 py-3 text-xs text-obsidian">
          <input
            type="checkbox"
            checked={giftWrap}
            onChange={(e) => setGiftWrap(e.target.checked)}
          />
          <Gift className="h-4 w-4 text-champagne" />
          <span>Add Rani Roop signature gift box &amp; ribbon (+₹49)</span>
        </label>

        {/* Action Buttons */}
        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            disabled={!inStock || adding}
            onClick={handleAddToBag}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-obsidian px-6 py-3.5 text-xs font-semibold uppercase tracking-widest text-white transition hover:bg-tealDeep disabled:cursor-not-allowed disabled:bg-stone-300 cursor-pointer"
          >
            <ShoppingBag className="h-4 w-4 text-champagneLight" />
            {adding
              ? "Adding to Bag..."
              : inStock
              ? "Add to Shopping Bag"
              : "Out of Stock"}
          </button>

          <button
            type="button"
            onClick={() => toggleWishlist(product.id)}
            className={`inline-flex items-center justify-center gap-2 rounded-full border px-5 py-3.5 text-xs font-semibold transition cursor-pointer ${
              wishlisted
                ? "border-rose-300 bg-rose-50 text-rose-700"
                : "border-stone-300 bg-white text-obsidian hover:border-champagne"
            }`}
          >
            <Heart
              className={`h-4 w-4 ${
                wishlisted ? "fill-rose-500 text-rose-500" : ""
              }`}
            />
            {wishlisted ? "Wishlisted" : "Save"}
          </button>
        </div>

        {/* Trust Bar */}
        <div className="grid grid-cols-1 gap-3 rounded-2xl border border-stone-200 bg-white p-4 text-xs text-stone-600 sm:grid-cols-2">
          <div className="flex items-center gap-2">
            <Truck className="h-4 w-4 shrink-0 text-champagne" />
            <span>Pan-India tracked delivery</span>
          </div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-champagne" />
            <span>Server-verified pricing &amp; live stock</span>
          </div>
        </div>

        {/* Specifications Table */}
        {specEntries.length > 0 && (
          <div className="rounded-2xl border border-stone-200 bg-white p-5">
            <h2 className="font-editorial text-xl font-semibold text-obsidian">
              Specifications
            </h2>
            <dl className="mt-3 divide-y divide-stone-100 text-xs">
              {specEntries.map((spec) => (
                <div
                  key={spec.key}
                  className="flex justify-between gap-4 py-2"
                >
                  <dt className="font-semibold text-stone-500">
                    {spec.label}
                  </dt>
                  <dd className="text-right font-medium text-obsidian">
                    {spec.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {/* Care Instructions */}
        {product.careInstructions && (
          <div className="rounded-2xl border border-stone-200 bg-white p-5 text-xs text-stone-600">
            <h2 className="font-editorial text-xl font-semibold text-obsidian">
              Jewellery Care
            </h2>
            <p className="mt-2 leading-relaxed">{product.careInstructions}</p>
          </div>
        )}
      </div>
    </div>
  );
}
