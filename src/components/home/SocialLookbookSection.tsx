import React from "react";
import Image from "next/image";
import Link from "next/link";
import { Bookmark, Heart, MessageCircle, Send } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SAMPLE_PRODUCTS } from "@/data/sample-catalog";

export function SocialLookbookSection() {
  const feedItems = SAMPLE_PRODUCTS.slice(0, 5);

  return (
    <section
      aria-label="Fresh off the feed lookbook showcase"
      className="border-t border-champagne/20 bg-[#1C1816] py-18 text-ivory md:py-24"
    >
      <Container>
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[11px] font-medium uppercase tracking-[0.26em] text-champagne">
            Community &amp; Styling &middot; Sample Preview
          </p>
          <h2 className="mt-2.5 font-serif text-3xl font-normal text-ivory sm:text-4xl lg:text-[42px]">
            Fresh Off the Feed
          </h2>
          <p className="mt-3 text-sm text-ivory/70">
            Tap any look to preview the piece—designed to mirror our social
            boutique showcase across Instagram &amp; WhatsApp.
          </p>
        </div>

        {/* 5-Card Staggered Instagram-Style Lookbook Grid */}
        <div className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5 lg:items-center lg:gap-5">
          {feedItems.map((product, index) => {
            const isTall = index % 2 === 1;
            return (
              <Link
                key={product.id}
                href={`/products/${product.slug}`}
                className={`group flex flex-col overflow-hidden rounded-2xl border border-ivory/15 bg-porcelain text-espresso shadow-[0_18px_40px_-14px_rgba(0,0,0,0.45)] transition-all duration-300 hover:-translate-y-1.5 hover:border-champagne ${
                  isTall ? "lg:-translate-y-3" : ""
                }`}
              >
                {/* Mini Feed Header */}
                <div className="flex items-center gap-2 px-3 py-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-champagne/70 bg-ivory text-[9px] font-serif font-semibold text-burnished">
                    RR
                  </span>
                  <span className="truncate text-[11px] font-medium text-espresso">
                    @raniroopornaments
                  </span>
                </div>

                {/* Square Jewellery Photo */}
                <div className="relative aspect-square w-full overflow-hidden bg-[#1A1614]">
                  <Image
                    src={product.image}
                    alt={product.title}
                    fill
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>

                {/* Feed Footer Bar */}
                <div className="px-3 py-3">
                  <div className="flex items-center justify-between text-espresso/80">
                    <div className="flex items-center gap-2.5">
                      <Heart className="h-3.5 w-3.5 text-rose-gold" />
                      <MessageCircle className="h-3.5 w-3.5" />
                      <Send className="h-3.5 w-3.5" />
                    </div>
                    <Bookmark className="h-3.5 w-3.5" />
                  </div>
                  <p className="mt-2 truncate font-serif text-sm text-espresso group-hover:text-burnished">
                    {product.title}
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
