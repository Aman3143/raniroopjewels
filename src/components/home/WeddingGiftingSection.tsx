import React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Cake,
  Crown,
  Gift,
  HeartHandshake,
  Sparkles,
  Star,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";

const OCCASION_TILES = [
  {
    title: "Wedding Return Gifts",
    subtitle: "Graceful ceremony favours",
    href: "/collections/wedding-return-gifts",
    icon: Crown,
    accent: true,
  },
  {
    title: "Birthday Hampers",
    subtitle: "Ready-to-gift keepsakes",
    href: "/collections/birthday-occasion-gifts",
    icon: Cake,
    accent: false,
  },
  {
    title: "Festive Celebrations",
    subtitle: "Diwali, Rakhi & more",
    href: "/collections/gift-hampers",
    icon: Sparkles,
    accent: false,
  },
  {
    title: "Anniversary Gifts",
    subtitle: "Timeless jewellery sets",
    href: "/collections/jewellery-sets",
    icon: HeartHandshake,
    accent: false,
  },
  {
    title: "Bridesmaid Boxes",
    subtitle: "Custom coordinated sets",
    href: "/custom-hampers",
    icon: Gift,
    accent: true,
  },
  {
    title: "Just Because",
    subtitle: "Charms & keychains",
    href: "/collections/decorative-keychains",
    icon: Star,
    accent: false,
  },
];

export function WeddingGiftingSection() {
  return (
    <section
      aria-label="Gifts that speak the occasion"
      className="border-t border-sand bg-porcelain/85 py-16 md:py-24"
    >
      <Container>
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
          {/* Left Editorial Gifting Visual */}
          <div className="lg:col-span-5">
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl border border-sand bg-cream shadow-[0_18px_42px_-14px_rgba(35,31,29,0.16)]">
              <Image
                src="/images/spotlight-wedding.jpg"
                alt="Rani Roop Ornaments ivory and muted rose-gold ribbon wedding return gift boxes and hampers"
                fill
                sizes="(max-width: 1024px) 100vw, 42vw"
                className="object-cover"
              />
            </div>
          </div>

          {/* Right Occasion Icon Grid (Candere-inspired clean split) */}
          <div className="lg:col-span-7">
            <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-burnished">
              Weddings &amp; Celebrations
            </p>
            <h2 className="mt-2.5 font-serif text-3xl leading-tight font-normal text-espresso sm:text-4xl lg:text-[44px]">
              Gifts That Speak the Occasion
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-taupe sm:text-[15px]">
              Whether you are choosing a single birthday surprise or planning
              coordinated wedding return gifts, discover curated hampers made to
              delight.
            </p>

            {/* 3x2 Occasion Tile Grid */}
            <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3">
              {OCCASION_TILES.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.title}
                    href={item.href}
                    className={`group flex flex-col items-center rounded-2xl border p-5 text-center transition-all duration-200 hover:-translate-y-1 ${
                      item.accent
                        ? "border-champagne/70 bg-ivory hover:border-burnished hover:shadow-[var(--shadow-card-hover)]"
                        : "border-sand/80 bg-ivory/50 hover:border-champagne hover:bg-ivory"
                    }`}
                  >
                    <span className="flex h-11 w-11 items-center justify-center rounded-full border border-champagne/50 bg-porcelain text-burnished transition-colors group-hover:border-burnished group-hover:bg-espresso group-hover:text-champagne">
                      <Icon className="h-5 w-5 stroke-[1.5]" />
                    </span>
                    <h3 className="mt-3.5 font-serif text-lg leading-snug text-espresso group-hover:text-burnished">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-[11px] text-taupe">
                      {item.subtitle}
                    </p>
                  </Link>
                );
              })}
            </div>

            <div className="mt-9 flex flex-wrap gap-3.5">
              <Button
                href="/custom-hampers"
                variant="primary"
                className="rounded-full px-8 shadow-[0_8px_24px_-6px_rgba(35,31,29,0.35)]"
              >
                Design Custom Hamper
              </Button>
              <Button
                href="/collections/gift-hampers"
                variant="outline"
                className="rounded-full px-7"
              >
                Explore Ready Hampers
              </Button>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
