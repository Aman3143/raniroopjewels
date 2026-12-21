"use client";

import React, { useState } from "react";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ProductCard } from "@/components/ui/ProductCard";
import { SAMPLE_PRODUCTS } from "@/data/sample-catalog";

type FilterTab = "featured" | "anti-tarnish" | "sets" | "gifting";

const TABS: { id: FilterTab; label: string }[] = [
  { id: "featured", label: "Featured Edit" },
  { id: "anti-tarnish", label: "Anti-Tarnish" },
  { id: "sets", label: "Jewellery & Sets" },
  { id: "gifting", label: "Gifting & Hampers" },
];

export function FeaturedCollectionSection() {
  const [activeTab, setActiveTab] = useState<FilterTab>("featured");

  const products = SAMPLE_PRODUCTS.filter((p) => {
    if (activeTab === "featured") return p.isFeatured;
    if (activeTab === "anti-tarnish")
      return p.collectionTags.includes("anti-tarnish-jewellery");
    if (activeTab === "sets")
      return ["necklaces-chains", "rings", "earrings", "jewellery-sets"].includes(
        p.categorySlug
      );
    return (
      p.categorySlug === "gift-hampers" ||
      p.categorySlug === "wedding-return-gifts" ||
      p.collectionTags.includes("gift-hampers")
    );
  }).slice(0, 4);

  return (
    <section
      aria-label="Featured jewellery collection"
      className="border-t border-sand/70 bg-ivory py-16 md:py-24"
    >
      <Container>
        <SectionHeading
          eyebrow="Featured Edit · Sample Preview"
          title="Featured Jewellery Collection"
          description="Explore our boutique product showcase across everyday anti-tarnish pieces, festive sets, and curated gifts."
          align="center"
          actionLabel="Explore All Pieces"
          actionHref="/shop"
        />

        {/* Interactive Boutique Category Tabs */}
        <div
          role="tablist"
          aria-label="Filter featured collection"
          className="mb-10 flex flex-wrap items-center justify-center gap-2.5"
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-full border px-5 py-2 text-[11px] font-medium uppercase tracking-[0.16em] transition-all duration-200 cursor-pointer ${
                  isActive
                    ? "border-espresso bg-espresso text-ivory shadow-[0_6px_18px_-6px_rgba(35,31,29,0.35)]"
                    : "border-sand bg-porcelain text-espresso/80 hover:border-champagne hover:text-burnished"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </Container>
    </section>
  );
}
