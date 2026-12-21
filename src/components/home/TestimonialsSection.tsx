import React from "react";
import Image from "next/image";
import { Quote } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SAMPLE_TESTIMONIALS } from "@/data/sample-catalog";

const THUMBNAILS = [
  "/images/cat-necklaces.jpg",
  "/images/spotlight-wedding.jpg",
  "/images/cat-hampers.jpg",
];

export function TestimonialsSection() {
  return (
    <section
      aria-label="Customer testimonials sample preview"
      className="border-t border-sand bg-cream/70 py-18 md:py-24"
    >
      <Container>
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-burnished">
            Client Reflections &middot; Sample Content
          </p>
          <h2 className="mt-2.5 font-serif text-3xl font-normal text-espresso sm:text-4xl">
            Words from Our Community
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-taupe">
            Clearly marked placeholder reviews previewing our editorial card
            layout. Verified customer reviews will replace these upon launch.
          </p>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-7">
          {SAMPLE_TESTIMONIALS.map((item, idx) => (
            <figure
              key={item.id}
              className="relative flex flex-col justify-between rounded-2xl border border-sand bg-porcelain p-7 pt-12 shadow-[0_14px_34px_-12px_rgba(35,31,29,0.12)]"
            >
              {/* Floating Circular Product Thumbnail (Candere-inspired polish) */}
              <div className="absolute -top-7 left-7 h-14 w-14 overflow-hidden rounded-full border-2 border-champagne bg-espresso shadow-md">
                <Image
                  src={THUMBNAILS[idx % THUMBNAILS.length]}
                  alt={`${item.occasion} preview`}
                  fill
                  sizes="56px"
                  className="object-cover"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <Quote className="h-5 w-5 text-champagne" />
                  <span className="rounded-full border border-rose-gold/45 bg-ivory px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-taupe">
                    Sample Placeholder
                  </span>
                </div>
                <blockquote className="mt-4 font-serif text-xl leading-relaxed text-espresso">
                  &ldquo;{item.quote}&rdquo;
                </blockquote>
              </div>

              <figcaption className="mt-6 border-t border-sand pt-4">
                <p className="text-sm font-medium text-burnished">{item.author}</p>
                <p className="mt-0.5 text-xs text-taupe">
                  {item.location} &middot; {item.occasion}
                </p>
              </figcaption>
            </figure>
          ))}
        </div>
      </Container>
    </section>
  );
}
