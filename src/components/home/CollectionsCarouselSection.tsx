"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";

const SPOTLIGHT_COLLECTIONS = [
  {
    slug: "necklaces-chains",
    title: "Dreamy Necklaces",
    tagline: "Delicate pendants & layered chains",
    image: "/images/cat-necklaces.jpg",
  },
  {
    slug: "jewellery-sets",
    title: "Royal Celebrations",
    tagline: "Coordinated chokers & festive drops",
    image: "/images/cat-sets.jpg",
  },
  {
    slug: "rings",
    title: "Sculptural Rings",
    tagline: "Minimalist & stackable silhouettes",
    image: "/images/cat-rings.jpg",
  },
  {
    slug: "anti-tarnish-jewellery",
    title: "Anti-Tarnish Edit",
    tagline: "Lustrous everyday fashion jewellery",
    image: "/images/spotlight-antitarnish.jpg",
  },
  {
    slug: "wedding-return-gifts",
    title: "Wedding Favours",
    tagline: "Curated boxes & bespoke hampers",
    image: "/images/spotlight-wedding.jpg",
  },
];

export function CollectionsCarouselSection() {
  const [centerIndex, setCenterIndex] = useState(1);

  const total = SPOTLIGHT_COLLECTIONS.length;
  const prev = () => setCenterIndex((i) => (i - 1 + total) % total);
  const next = () => setCenterIndex((i) => (i + 1) % total);

  // Show 3 cards on desktop (prev, center, next) with center elevated
  const visibleIndices = [
    (centerIndex - 1 + total) % total,
    centerIndex,
    (centerIndex + 1) % total,
  ];

  const activeCollection = SPOTLIGHT_COLLECTIONS[centerIndex];

  return (
    <section
      aria-label="Collections you will love"
      className="relative overflow-hidden bg-[#1C1816] py-18 text-ivory md:py-24"
    >
      <Container>
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[11px] font-medium uppercase tracking-[0.26em] text-champagne">
            Curated Edits
          </p>
          <h2 className="mt-2.5 font-serif text-3xl font-normal text-ivory sm:text-4xl lg:text-[44px]">
            Collections You&apos;ll Love
          </h2>
          <p className="mt-3 text-sm text-ivory/70 sm:text-[15px]">
            Handpicked moods crafted to move effortlessly from everyday chic to
            wedding-season glamour.
          </p>
        </div>

        {/* Center-Focused Spotlight Carousel */}
        <div className="relative mt-12">
          <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-3 md:gap-7">
            {visibleIndices.map((itemIdx, position) => {
              const col = SPOTLIGHT_COLLECTIONS[itemIdx];
              const isCenter = position === 1;

              return (
                <Link
                  key={`${col.slug}-${position}`}
                  href={`/collections/${col.slug}`}
                  className={`group relative block overflow-hidden rounded-2xl border transition-all duration-500 ${
                    isCenter
                      ? "aspect-[4/5] border-champagne/70 shadow-[0_24px_60px_-15px_rgba(197,164,109,0.28)] md:scale-[1.04]"
                      : "hidden aspect-[4/4.3] border-ivory/15 opacity-75 hover:opacity-100 md:block"
                  }`}
                >
                  <Image
                    src={col.image}
                    alt={col.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#14100E]/90 via-[#14100E]/20 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-6 text-center">
                    <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-champagne">
                      {col.tagline}
                    </p>
                    <h3 className="mt-1.5 font-serif text-2xl font-normal text-ivory sm:text-3xl">
                      {col.title}
                    </h3>
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Circular Prev/Next Controls + Glowing CTA */}
          <div className="mt-10 flex items-center justify-center gap-5">
            <button
              type="button"
              onClick={prev}
              aria-label="Previous collection"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-ivory/25 bg-ivory/10 text-ivory transition-colors hover:border-champagne hover:bg-champagne hover:text-espresso cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <Button
              href={`/collections/${activeCollection.slug}`}
              variant="gold"
              className="rounded-full px-8 shadow-[0_0_24px_rgba(197,164,109,0.38)]"
            >
              Explore {activeCollection.title}
            </Button>

            <button
              type="button"
              onClick={next}
              aria-label="Next collection"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-ivory/25 bg-ivory/10 text-ivory transition-colors hover:border-champagne hover:bg-champagne hover:text-espresso cursor-pointer"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      </Container>
    </section>
  );
}
