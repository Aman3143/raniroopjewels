"use client";

import React from "react";
import Image from "next/image";
import { useStore } from "@/context/StoreContext";

const FEATURED_EDITS = [
  {
    key: "pocket",
    eyebrow: "Under ₹249",
    eyebrowClass: "text-champagneLight",
    title: "Pocket Friendly",
    subtitle: "Everyday rings & dainty pendants",
    img: "/images/rr/img_7.jpg",
    bgClass: "bg-tealDeep",
  },
  {
    key: "giftboxes",
    eyebrow: "Free Shipping",
    eyebrowClass: "text-purple-200",
    title: "Giftables & Boxes",
    subtitle: "Curated birthday boxes from ₹499",
    img: "/images/rr/img_2.jpg",
    bgClass: "bg-purple-950",
  },
  {
    key: "sets",
    eyebrow: "Occasion Wear",
    eyebrowClass: "text-champagneLight",
    title: "Matching Sets",
    subtitle: "Coordinated statement looks",
    img: "/images/rr/img_9.jpg",
    bgClass: "bg-slate-900",
  },
  {
    key: "hampers",
    eyebrow: "Bulk Orders",
    eyebrowClass: "text-champagneLight",
    title: "Wedding Hampers",
    subtitle: "Customised guest gifts from ₹299",
    img: "/images/rr/img_13.jpg",
    bgClass: "bg-obsidian",
  },
] as const;

export function CollectionsGrid() {
  const { selectCategoryAndScroll, setIsHamperModalOpen } = useStore();

  const handleClick = (key: string) => {
    if (key === "pocket") return selectCategoryAndScroll("all", "under249");
    if (key === "giftboxes") return selectCategoryAndScroll("Gift Boxes");
    if (key === "sets") return selectCategoryAndScroll("Sets");
    if (key === "hampers") return setIsHamperModalOpen(true);
  };

  return (
    <section className="border-y border-stone-200/70 bg-white py-10 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-7 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-champagne">
              Featured Edits
            </p>
            <h2 className="font-editorial text-3xl font-semibold text-obsidian sm:text-4xl">
              Collections You&apos;ll Love
            </h2>
          </div>
          <p className="text-xs text-stone-500 sm:text-sm">
            Tap any collection to filter designs instantly.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURED_EDITS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => handleClick(item.key)}
              className={`group relative aspect-[4/3] overflow-hidden rounded-2xl text-left text-white shadow-sm cursor-pointer ${item.bgClass}`}
            >
              <Image
                src={item.img}
                alt={item.title}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                className="img-zoom object-cover opacity-85"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-obsidian/90 via-obsidian/30 to-transparent" />
              <div className="absolute right-0 bottom-0 left-0 p-4">
                <span
                  className={`text-[10px] font-semibold uppercase tracking-widest ${item.eyebrowClass}`}
                >
                  {item.eyebrow}
                </span>
                <h3 className="font-editorial mt-0.5 text-2xl leading-tight font-semibold">
                  {item.title}
                </h3>
                <p className="mt-0.5 text-xs text-stone-200">{item.subtitle}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
