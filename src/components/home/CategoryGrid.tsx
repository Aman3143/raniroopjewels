"use client";

import React from "react";
import Image from "next/image";
import { CATEGORY_CARDS } from "@/data/catalog";
import { useStore } from "@/context/StoreContext";
import type { StorefrontHomeCategory } from "@/lib/admin/banners";

interface CategoryGridProps {
  categories?: StorefrontHomeCategory[];
}

export function CategoryGrid({ categories }: CategoryGridProps = {}) {
  const { selectCategoryAndScroll } = useStore();

  const cards = CATEGORY_CARDS.map((fallback) => {
    const dbMatch = categories?.find(
      (c) =>
        c.name.toLowerCase() === fallback.id.toLowerCase() ||
        c.slug.toLowerCase() === fallback.id.toLowerCase()
    );
    return {
      id: fallback.id,
      label: dbMatch?.name ?? fallback.label,
      img: dbMatch?.imageUrl || fallback.img,
      alt: dbMatch?.imageAlt || dbMatch?.name || fallback.label,
    };
  });

  return (
    <section id="categoriesSection" className="bg-ivory py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-9 max-w-xl text-center sm:mb-11">
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-champagne">
            Curated For You
          </p>
          <h2 className="font-editorial text-3xl font-semibold text-obsidian sm:text-4xl">
            Shop By Category
          </h2>
          <p className="mt-1.5 text-sm text-stone-500">
            So that you don&apos;t run out of options to choose from!
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 lg:grid-cols-6">
          {cards.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => selectCategoryAndScroll(card.id)}
              className="card-lift group flex flex-col rounded-2xl border border-stone-200/80 bg-white p-2.5 text-center shadow-sm cursor-pointer"
            >
              <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-obsidian">
                <Image
                  src={card.img}
                  alt={card.alt}
                  fill
                  quality={78}
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw"
                  className="img-zoom object-cover"
                />
              </div>
              <span className="font-signature mt-2.5 pb-0.5 text-xl leading-none text-obsidian transition group-hover:text-champagne sm:text-[22px]">
                {card.label}
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
