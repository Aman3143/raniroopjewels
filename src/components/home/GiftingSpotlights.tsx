"use client";

import React from "react";
import Image from "next/image";
import { CalendarHeart, ShoppingBag } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import type { StorefrontHomeBanner } from "@/lib/admin/banners";

interface GiftingSpotlightsProps {
  spotlights?: StorefrontHomeBanner[];
}

export function GiftingSpotlights({ spotlights }: GiftingSpotlightsProps = {}) {
  const lavenderImg = spotlights?.[0]?.desktopImageUrl || "/images/rr/img_2.jpg";
  const lavenderAlt = spotlights?.[0]?.altText || "Lavender Delight Gift Box";
  const weddingImg = spotlights?.[1]?.desktopImageUrl || "/images/rr/img_13.jpg";
  const {
    addToCart,
    openQuickView,
    setIsHamperModalOpen,
    findProductBySlugPrefix,
  } = useStore();

  const handleAddLavender = () => {
    const box = findProductBySlugPrefix("rr-08");
    if (box) addToCart(box, box.finishes[0], false, "", true);
  };

  return (
    <section className="border-t border-stone-200/70 bg-white py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Lavender Delight Box Spotlight */}
          <div className="grid overflow-hidden rounded-3xl border border-purple-200/70 bg-blush shadow-sm sm:grid-cols-5">
            <div className="relative aspect-square sm:col-span-2 sm:aspect-auto">
              <Image
                src={lavenderImg}
                alt={lavenderAlt}
                fill
                sizes="(max-width: 1024px) 100vw, 22vw"
                className="object-cover"
              />
            </div>
            <div className="flex flex-col justify-center p-6 sm:col-span-3 sm:p-8">
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-purple-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-purple-800">
                Birthday Bestseller
              </span>
              <h3 className="font-editorial mt-3 text-3xl font-semibold text-obsidian">
                Lavender Delight Box
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-stone-600">
                Includes bow stud earrings, dainty butterfly necklace, gold cuff
                bracelet, amethyst-tone beaded bracelet &amp; satin ribbon gift
                box.
              </p>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-obsidian">₹599</span>
                <span className="text-sm text-stone-400 line-through">₹999</span>
                <span className="text-xs font-semibold text-emerald-700">
                  + Free Shipping
                </span>
              </div>
              <div className="mt-5 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={handleAddLavender}
                  className="flex items-center gap-2 rounded-full bg-obsidian px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-tealDeep cursor-pointer"
                >
                  <ShoppingBag className="h-3.5 w-3.5 text-champagneLight" />
                  Add Box to Bag
                </button>
                <button
                  type="button"
                  onClick={() => openQuickView("rr-08")}
                  className="rounded-full border border-stone-300 px-4 py-2.5 text-xs font-semibold text-obsidian transition hover:bg-white cursor-pointer"
                >
                  View Details
                </button>
              </div>
            </div>
          </div>

          {/* Wedding Return Gift Hampers Spotlight */}
          <div className="grid overflow-hidden rounded-3xl border border-champagne/30 bg-obsidian text-white shadow-md sm:grid-cols-5">
            <div className="relative aspect-square sm:col-span-2 sm:aspect-auto">
              <Image
                src={weddingImg}
                alt="Wedding Return Gift Hampers"
                fill
                sizes="(max-width: 1024px) 100vw, 22vw"
                className="object-cover"
              />
            </div>
            <div className="flex flex-col justify-center p-6 sm:col-span-3 sm:p-8">
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-champagne/40 bg-champagne/20 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-champagneLight">
                Custom &amp; Bulk Orders
              </span>
              <h3 className="font-editorial mt-3 text-3xl font-semibold text-white">
                Wedding Return Gift Hampers
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-stone-300">
                Make every celebration memorable with fairy-lit velvet pouch
                hampers tailored to your guest count, colour theme &amp; budget.
              </p>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-xs text-stone-400">Starting at</span>
                <span className="text-2xl font-bold text-champagneLight">
                  ₹299
                </span>
                <span className="text-xs text-stone-300">/ hamper</span>
              </div>
              <div className="mt-5">
                <button
                  type="button"
                  onClick={() => setIsHamperModalOpen(true)}
                  className="flex items-center gap-2 rounded-full bg-champagne px-5 py-2.5 text-xs font-semibold text-obsidian transition hover:bg-champagneLight cursor-pointer"
                >
                  <CalendarHeart className="h-4 w-4" />
                  Request Bulk Quote
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
