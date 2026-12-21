import React from "react";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ProductCard } from "@/components/ui/ProductCard";
import { SAMPLE_PRODUCTS } from "@/data/sample-catalog";

export function BestsellersSection() {
  const bestsellers = SAMPLE_PRODUCTS.filter((p) => p.isBestsellerPreview).slice(0, 4);

  return (
    <section
      aria-label="Best-selling products preview"
      className="border-t border-sand bg-cream/45 py-16 md:py-22"
    >
      <Container>
        <SectionHeading
          eyebrow="Most Admired &middot; Sample Preview"
          title="Best-Selling Products"
          description="Sample showcase of our most-loved jewellery pieces and gifting favourites across India."
          align="left"
          actionLabel="View Full Catalogue"
          actionHref="/shop"
        />

        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-4">
          {bestsellers.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </Container>
    </section>
  );
}
