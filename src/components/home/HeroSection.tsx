"use client";

import React, { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";

interface HeroSlide {
  id: string;
  eyebrow: string;
  headline: string;
  subcopy: string;
  image: string;
  imageAlt: string;
  primaryCta: { label: string; href: string };
  secondaryCta: { label: string; href: string };
  theme: "light" | "dark";
}

const HERO_SLIDES: HeroSlide[] = [
  {
    id: "editorial-signature",
    eyebrow: "Rani Roop Ornaments · Signature Boutique",
    headline: "Timeless Adornments & Thoughtful Gifting",
    subcopy:
      "Explore refined anti-tarnish fashion jewellery, celebratory sets, and curated gift hampers thoughtfully styled for modern Indian occasions.",
    image: "/images/hero-editorial.jpg",
    imageAlt:
      "Rani Roop Ornaments champagne gold necklaces, earrings, and rings on warm travertine stone",
    primaryCta: { label: "Explore Jewellery", href: "/shop" },
    secondaryCta: { label: "Custom Hampers", href: "/custom-hampers" },
    theme: "light",
  },
  {
    id: "royal-sets-edit",
    eyebrow: "Celebration & Festive Showcase",
    headline: "Radiant Jewellery Made to Shine After Dusk",
    subcopy:
      "From sculptural rings and luminous pearl drops to coordinated festive sets designed to elevate every evening and wedding celebration.",
    image: "/images/cat-sets.jpg",
    imageAlt:
      "Rani Roop Ornaments champagne gold choker and matching drop earrings on dark velvet",
    primaryCta: { label: "Shop Jewellery Sets", href: "/collections/jewellery-sets" },
    secondaryCta: { label: "Browse Necklaces", href: "/collections/necklaces-chains" },
    theme: "dark",
  },
  {
    id: "wedding-gifting-edit",
    eyebrow: "Weddings · Birthdays · Return Gifts",
    headline: "Bespoke Gift Hampers Crafted for Your Occasion",
    subcopy:
      "Curated jewellery boxes, decorative keychains, and coordinated wedding return gifts tailored to your celebration palette across India.",
    image: "/images/spotlight-wedding.jpg",
    imageAlt:
      "Ivory and muted rose-gold ribboned wedding return gift boxes and luxury hampers",
    primaryCta: { label: "Enquire for Hampers", href: "/custom-hampers" },
    secondaryCta: { label: "View Gifting", href: "/collections/gift-hampers" },
    theme: "light",
  },
];

export function HeroSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const nextSlide = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length);
  }, []);

  const prevSlide = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  }, []);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(nextSlide, 6500);
    return () => window.clearInterval(timer);
  }, [paused, nextSlide]);

  const slide = HERO_SLIDES[activeIndex];
  const isDark = slide.theme === "dark";

  return (
    <section aria-label="Featured Rani Roop Ornaments showcase">
      {/* Interactive Full-Bleed Hero Carousel */}
      <div
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        className={`relative overflow-hidden transition-colors duration-500 ${
          isDark ? "bg-[#1A1614] text-ivory" : "bg-cream/70 text-espresso"
        }`}
      >
        <div className="grid min-h-[520px] grid-cols-1 lg:min-h-[600px] lg:grid-cols-12">
          {/* Copy Column */}
          <div className="order-2 flex items-center py-12 sm:py-16 lg:order-1 lg:col-span-5 lg:py-20">
            <Container className="lg:pr-6">
              <div key={slide.id} className="animate-fade-up max-w-lg">
                <p
                  className={`text-[11px] font-medium uppercase tracking-[0.24em] ${
                    isDark ? "text-champagne" : "text-burnished"
                  }`}
                >
                  {slide.eyebrow}
                </p>
                <h1
                  className={`mt-4 font-serif text-4xl leading-[1.1] font-normal tracking-tight sm:text-5xl lg:text-[54px] ${
                    isDark ? "text-ivory" : "text-espresso"
                  }`}
                >
                  {slide.headline}
                </h1>
                <p
                  className={`mt-5 text-sm leading-relaxed sm:text-[15px] ${
                    isDark ? "text-ivory/75" : "text-taupe"
                  }`}
                >
                  {slide.subcopy}
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3.5">
                  <Button
                    href={slide.primaryCta.href}
                    variant={isDark ? "gold" : "primary"}
                    className="rounded-full px-7"
                  >
                    {slide.primaryCta.label}
                  </Button>
                  <Button
                    href={slide.secondaryCta.href}
                    variant="outline"
                    className={`rounded-full px-7 ${
                      isDark
                        ? "border-ivory/30 text-ivory hover:border-champagne hover:text-champagne"
                        : ""
                    }`}
                  >
                    {slide.secondaryCta.label}
                  </Button>
                </div>

                {/* Carousel Controls */}
                <div className="mt-10 flex items-center gap-4">
                  <div className="flex items-center gap-2" role="tablist" aria-label="Hero slides">
                    {HERO_SLIDES.map((s, idx) => (
                      <button
                        key={s.id}
                        type="button"
                        role="tab"
                        aria-selected={idx === activeIndex}
                        aria-label={`Go to slide ${idx + 1}: ${s.headline}`}
                        onClick={() => setActiveIndex(idx)}
                        className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                          idx === activeIndex
                            ? "w-8 bg-champagne"
                            : isDark
                            ? "w-2.5 bg-ivory/30 hover:bg-ivory/60"
                            : "w-2.5 bg-espresso/20 hover:bg-espresso/45"
                        }`}
                      />
                    ))}
                  </div>

                  <div className="ml-auto flex items-center gap-2">
                    <button
                      type="button"
                      onClick={prevSlide}
                      aria-label="Previous slide"
                      className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors cursor-pointer ${
                        isDark
                          ? "border-ivory/25 text-ivory hover:border-champagne hover:text-champagne"
                          : "border-sand bg-ivory/80 text-espresso hover:border-burnished hover:text-burnished"
                      }`}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={nextSlide}
                      aria-label="Next slide"
                      className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors cursor-pointer ${
                        isDark
                          ? "border-ivory/25 text-ivory hover:border-champagne hover:text-champagne"
                          : "border-sand bg-ivory/80 text-espresso hover:border-burnished hover:text-burnished"
                      }`}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </Container>
          </div>

          {/* Photography Column */}
          <div className="relative order-1 aspect-[16/11] w-full overflow-hidden bg-[#1A1614] lg:order-2 lg:col-span-7 lg:aspect-auto">
            <Image
              key={slide.image}
              src={slide.image}
              alt={slide.imageAlt}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 58vw"
              className="object-cover object-center transition-opacity duration-500"
            />
            <div
              className={`pointer-events-none absolute inset-0 ${
                isDark
                  ? "bg-gradient-to-r from-[#1A1614]/60 via-transparent to-transparent"
                  : "bg-gradient-to-t from-espresso/15 via-transparent to-transparent lg:bg-gradient-to-r lg:from-ivory/20 lg:via-transparent lg:to-transparent"
              }`}
            />
          </div>
        </div>
      </div>

      {/* Dramatic Dark Luxury Editorial Intro Band (Candere-inspired rhythm) */}
      <div className="border-y border-champagne/25 bg-[#1C1816] py-10 text-center text-ivory md:py-12">
        <Container>
          <p className="text-[11px] font-medium uppercase tracking-[0.28em] text-champagne">
            Welcome to Rani Roop Ornaments
          </p>
          <p className="mx-auto mt-3 max-w-3xl font-serif text-2xl leading-relaxed font-normal text-ivory/95 sm:text-3xl">
            Where everyday anti-tarnish elegance meets the warmth of Indian
            gifting—curated pieces and bespoke hampers made to be treasured.
          </p>
        </Container>
      </div>
    </section>
  );
}
