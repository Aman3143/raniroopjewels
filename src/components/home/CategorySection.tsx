import React from "react";
import Image from "next/image";
import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { SAMPLE_CATEGORIES } from "@/data/sample-catalog";

const SCRIPT_CAPTIONS: Record<string, string> = {
  "anti-tarnish-jewellery": "Chains of Charm",
  "necklaces-chains": "Dreamy Necklaces",
  rings: "Charming Rings",
  earrings: "Versatile Earrings",
  "bracelets-bangles": "Stylish Bracelets",
  "jewellery-sets": "Regal Sets",
  "gift-hampers": "Curated Hampers",
  "wedding-return-gifts": "Wedding Favours",
};

export function CategorySection() {
  const featuredCategories = SAMPLE_CATEGORIES.filter((c) => c.featuredOnHome);

  return (
    <section
      aria-labelledby="shop-by-category-heading"
      className="py-16 md:py-24"
    >
      <Container>
        <SectionHeading
          eyebrow="Curated Departments"
          title="Shop by Category"
          description="Explore luminous jewellery and keepsake gifting collections crafted to shine across every occasion."
          align="center"
          actionLabel="View All Categories"
          actionHref="/shop"
        />

        {/* Gallery / Polaroid Frame Grid inspired by luxury boutique showcase */}
        <div className="grid grid-cols-2 gap-4 sm:gap-7 lg:grid-cols-4 lg:gap-8">
          {featuredCategories.map((category, index) => {
            const scriptTitle = SCRIPT_CAPTIONS[category.slug] ?? category.name;
            const isOffset = index % 2 === 1;

            return (
              <Link
                key={category.slug}
                href={`/collections/${category.slug}`}
                className={`group flex flex-col rounded-2xl border border-sand/75 bg-porcelain p-2.5 pb-5 shadow-[0_12px_32px_-12px_rgba(35,31,29,0.13)] transition-all duration-300 hover:-translate-y-1.5 hover:border-champagne/80 hover:shadow-[0_20px_40px_-14px_rgba(35,31,29,0.2)] sm:p-3 sm:pb-6 ${
                  isOffset ? "lg:translate-y-4 lg:hover:translate-y-2.5" : ""
                }`}
              >
                <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-espresso">
                  <Image
                    src={category.image}
                    alt={category.name}
                    fill
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 25vw"
                    className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06]"
                  />
                </div>

                <div className="mt-4 px-1 text-center">
                  <h3 className="font-script text-2xl leading-tight text-espresso transition-colors group-hover:text-burnished sm:text-[26px]">
                    {scriptTitle}
                  </h3>
                  <p className="mt-1 text-[10px] font-medium uppercase tracking-[0.18em] text-taupe">
                    {category.name}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
