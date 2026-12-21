"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import {
  ArrowRight,
  BadgePercent,
  Boxes,
  CalendarHeart,
  ChevronLeft,
  ChevronRight,
  Copy,
  Gift,
  IndianRupee,
  MessageSquareHeart,
  Palette,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Tag,
  Truck,
  Zap,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import type { StorefrontHomeBanner } from "@/lib/admin/banners";

const TOTAL_SLIDES = 4;

interface HeroCarouselProps {
  banners?: StorefrontHomeBanner[];
}

export function HeroCarousel({ banners }: HeroCarouselProps = {}) {
  const slide0Img = banners?.[0]?.desktopImageUrl || "/images/rr/img_8.jpg";
  const slide1Img = banners?.[1]?.desktopImageUrl || "/images/rr/img_3.jpg";
  const slide2Img = banners?.[2]?.desktopImageUrl || "/images/rr/img_1.jpg";
  const slide3Img = banners?.[3]?.desktopImageUrl || "/images/rr/img_4.jpg";
  const {
    addToCart,
    openQuickView,
    setIsHamperModalOpen,
    selectCategoryAndScroll,
    findProductBySlugPrefix,
    applyCouponCode,
    showToast,
  } = useStore();

  const [activeSlide, setActiveSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef(0);

  const goToSlide = useCallback((idx: number) => {
    setActiveSlide(((idx % TOTAL_SLIDES) + TOTAL_SLIDES) % TOTAL_SLIDES);
  }, []);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % TOTAL_SLIDES);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [paused]);

  const handleCopySparkle = () => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText("SPARKLE10").catch(() => {});
    }
    applyCouponCode("SPARKLE10");
    showToast("Copied & auto-applied SPARKLE10 (10% OFF)!", "success");
  };

  const handleAddLavender = () => {
    const box = findProductBySlugPrefix("rr-08");
    if (box) addToCart(box, box.finishes[0], false, "", true);
  };

  const scrollToCatalog = () => {
    const el = document.getElementById("catalogSection");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured offers and collections"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => {
        touchStartX.current = e.changedTouches[0].screenX;
      }}
      onTouchEnd={(e) => {
        const diff = e.changedTouches[0].screenX - touchStartX.current;
        if (Math.abs(diff) > 45) {
          goToSlide(activeSlide + (diff < 0 ? 1 : -1));
        }
      }}
      className={`relative overflow-hidden bg-obsidian text-white select-none ${
        paused ? "hero-paused" : ""
      }`}
    >
      <div className="relative mx-auto max-w-7xl">
        <div className="relative min-h-[545px] sm:min-h-[520px] lg:min-h-[545px]">
          {/* Slide 1: Everyday Luxury */}
          <div
            className={`hero-slide absolute inset-0 flex items-center bg-obsidian ${
              activeSlide === 0 ? "active" : "inactive"
            }`}
          >
            <Image
              src={slide0Img}
              alt="Rani Roop Ornaments editorial collection"
              fill
              priority
              quality={80}
              sizes="100vw"
              className="object-cover object-right opacity-90"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-obsidian via-obsidian/85 sm:via-obsidian/70 to-transparent" />
            <div className="relative z-10 max-w-xl px-5 pt-8 pb-24 sm:px-14 sm:py-16 lg:px-20">
              <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-champagne/40 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-champagneLight backdrop-blur-sm">
                <Sparkles className="h-3.5 w-3.5" />
                Everyday Luxury · Starting at ₹150
              </span>
              <h1 className="font-editorial text-4xl leading-[1.06] font-semibold tracking-tight sm:text-5xl lg:text-6xl">
                Hi Sparkle Seeker!
                <br />
                <span className="font-medium italic text-champagneLight">
                  Jewellery made to be gifted.
                </span>
              </h1>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-stone-200/90 sm:text-base">
                Discover lightweight statement rings, dainty pendants, curated
                Lavender gift boxes, and bespoke wedding return hampers crafted
                for effortless shine.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={scrollToCatalog}
                  className="flex items-center gap-2 rounded-full bg-champagne px-6 py-3 text-sm font-semibold text-obsidian shadow-lg shadow-black/25 transition hover:bg-champagneLight cursor-pointer"
                >
                  Shop Bestsellers
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsHamperModalOpen(true)}
                  className="rounded-full border border-white/30 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20 cursor-pointer"
                >
                  Wedding Hampers · ₹299+
                </button>
              </div>
              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-stone-300">
                <span className="flex items-center gap-1.5">
                  <Truck className="h-3.5 w-3.5 text-champagneLight" /> Free
                  Shipping ₹599+
                </span>
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-champagneLight" />{" "}
                  Gift-Ready Box
                </span>
                <span className="flex items-center gap-1.5">
                  <IndianRupee className="h-3.5 w-3.5 text-champagneLight" />{" "}
                  UPI · Cards · COD
                </span>
              </div>
            </div>
          </div>

          {/* Slide 2: Lavender Delight Gift Box */}
          <div
            className={`hero-slide absolute inset-0 flex items-center bg-[#191122] ${
              activeSlide === 1 ? "active" : "inactive"
            }`}
          >
            <Image
              src={slide1Img}
              alt="Lavender Delight Gift Box offer"
              fill
              sizes="100vw"
              className="object-cover object-right opacity-90"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#191122] via-[#191122]/85 sm:via-[#191122]/65 to-transparent" />
            <div className="relative z-10 max-w-xl px-5 pt-12 pb-20 sm:px-14 sm:py-16 lg:px-20">
              <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-purple-300/40 bg-purple-400/20 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-purple-200 backdrop-blur-sm">
                <Gift className="h-3.5 w-3.5" />
                Birthday Special · Flat 40% Off
              </span>
              <h2 className="font-editorial text-4xl leading-[1.06] font-semibold tracking-tight sm:text-5xl lg:text-6xl">
                Lavender Delight Box
                <br />
                <span className="font-medium italic text-purple-200">
                  ₹599 + Free Shipping.
                </span>
              </h2>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-stone-200/90 sm:text-base">
                4 curated pieces inside one satin-ribboned keepsake box — bow
                studs, butterfly necklace, slim gold cuff &amp; beaded bracelet.
                Worth <span className="text-stone-400 line-through">₹999</span>!
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleAddLavender}
                  className="flex items-center gap-2 rounded-full bg-purple-200 px-6 py-3 text-sm font-semibold text-obsidian shadow-lg shadow-black/25 transition hover:bg-white cursor-pointer"
                >
                  Add Box · ₹599
                  <ShoppingBag className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => openQuickView("rr-08")}
                  className="rounded-full border border-white/30 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20 cursor-pointer"
                >
                  View What&apos;s Inside
                </button>
              </div>
              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-purple-100/90">
                <span className="flex items-center gap-1.5">
                  <BadgePercent className="h-3.5 w-3.5 text-purple-200" /> Save
                  ₹400 Today
                </span>
                <span className="flex items-center gap-1.5">
                  <MessageSquareHeart className="h-3.5 w-3.5 text-purple-200" />{" "}
                  Free Note Card
                </span>
              </div>
            </div>
          </div>

          {/* Slide 3: Wedding Return Gift Hampers */}
          <div
            className={`hero-slide absolute inset-0 flex items-center bg-[#18120B] ${
              activeSlide === 2 ? "active" : "inactive"
            }`}
          >
            <Image
              src={slide2Img}
              alt="Custom wedding return gift hampers"
              fill
              sizes="100vw"
              className="object-cover object-right opacity-90"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#18120B] via-[#18120B]/85 sm:via-[#18120B]/65 to-transparent" />
            <div className="relative z-10 max-w-xl px-5 pt-12 pb-20 sm:px-14 sm:py-16 lg:px-20">
              <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-champagne/50 bg-champagne/20 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-champagneLight backdrop-blur-sm">
                <CalendarHeart className="h-3.5 w-3.5" />
                Bulk Offer · Extra 15% Off on 50+
              </span>
              <h2 className="font-editorial text-4xl leading-[1.06] font-semibold tracking-tight sm:text-5xl lg:text-6xl">
                Wedding Return
                <br />
                <span className="font-medium italic text-champagneLight">
                  Gift Hampers · ₹299+
                </span>
              </h2>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-stone-200/90 sm:text-base">
                Customise fairy-lit velvet pouch hampers to match your wedding
                colours, event date &amp; guest budget. Fast bulk dispatch
                across India.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsHamperModalOpen(true)}
                  className="flex items-center gap-2 rounded-full bg-champagne px-6 py-3 text-sm font-semibold text-obsidian shadow-lg shadow-black/25 transition hover:bg-champagneLight cursor-pointer"
                >
                  Get Bulk Quote
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => selectCategoryAndScroll("Sets")}
                  className="rounded-full border border-white/30 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20 cursor-pointer"
                >
                  Explore 4-Piece Sets
                </button>
              </div>
              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-amber-100/90">
                <span className="flex items-center gap-1.5">
                  <Boxes className="h-3.5 w-3.5 text-champagneLight" /> MOQ 10
                  Hampers
                </span>
                <span className="flex items-center gap-1.5">
                  <Palette className="h-3.5 w-3.5 text-champagneLight" /> Custom
                  Ribbon Theme
                </span>
              </div>
            </div>
          </div>

          {/* Slide 4: Pocket-Friendly Under ₹249 */}
          <div
            className={`hero-slide absolute inset-0 flex items-center bg-[#091C1B] ${
              activeSlide === 3 ? "active" : "inactive"
            }`}
          >
            <Image
              src={slide3Img}
              alt="Everyday gold jewellery under ₹249"
              fill
              sizes="100vw"
              className="object-cover object-right opacity-90"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#091C1B] via-[#091C1B]/85 sm:via-[#091C1B]/65 to-transparent" />
            <div className="relative z-10 max-w-xl px-5 pt-12 pb-20 sm:px-14 sm:py-16 lg:px-20">
              <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-300/40 bg-emerald-400/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-200 backdrop-blur-sm">
                <Tag className="h-3.5 w-3.5" />
                Festive Deal · Extra 10% Off
              </span>
              <h2 className="font-editorial text-4xl leading-[1.06] font-semibold tracking-tight sm:text-5xl lg:text-6xl">
                Pocket-Friendly Glam
                <br />
                <span className="font-medium italic text-champagneLight">
                  All Picks Under ₹249.
                </span>
              </h2>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-stone-200/90 sm:text-base">
                Stack snake chains, solitaire cutout rings &amp; geometric bar
                pendants without breaking the bank. Apply code{" "}
                <strong className="text-champagneLight">SPARKLE10</strong> at
                checkout.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => selectCategoryAndScroll("all", "under249")}
                  className="flex items-center gap-2 rounded-full bg-champagne px-6 py-3 text-sm font-semibold text-obsidian shadow-lg shadow-black/25 transition hover:bg-champagneLight cursor-pointer"
                >
                  Shop Under ₹249
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleCopySparkle}
                  className="flex items-center gap-2 rounded-full border border-dashed border-champagneLight/70 bg-white/10 px-5 py-3 text-sm font-semibold text-champagneLight backdrop-blur-sm transition hover:bg-white/20 cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy SPARKLE10
                </button>
              </div>
              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-emerald-100/90">
                <span className="flex items-center gap-1.5">
                  <Zap className="h-3.5 w-3.5 text-champagneLight" /> Ships in
                  24 Hours
                </span>
                <span className="flex items-center gap-1.5">
                  <Star className="h-3.5 w-3.5 text-champagneLight" /> 4.8+
                  Customer Rating
                </span>
              </div>
            </div>
          </div>

          {/* Left / Right Arrows */}
          <button
            type="button"
            onClick={() => goToSlide(activeSlide - 1)}
            aria-label="Previous slide"
            className="absolute top-1/2 left-3 z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-obsidian/55 text-white backdrop-blur-sm transition hover:bg-obsidian/85 sm:flex cursor-pointer"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => goToSlide(activeSlide + 1)}
            aria-label="Next slide"
            className="absolute top-1/2 right-3 z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-obsidian/55 text-white backdrop-blur-sm transition hover:bg-obsidian/85 sm:flex cursor-pointer"
          >
            <ChevronRight className="h-5 w-5" />
          </button>

          {/* Animated Progress Dots + Counter */}
          <div className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/15 bg-obsidian/50 px-3.5 py-2 backdrop-blur-md">
            <div className="flex items-center gap-2">
              {Array.from({ length: TOTAL_SLIDES }).map((_, i) => {
                const isActive = i === activeSlide;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => goToSlide(i)}
                    aria-label={`Go to slide ${i + 1}`}
                    className={`relative h-1.5 overflow-hidden rounded-full bg-white/30 transition-all cursor-pointer ${
                      isActive ? "w-10" : "w-6"
                    }`}
                  >
                    {isActive && (
                      <span
                        key={activeSlide}
                        className="hero-dot-fill block h-full rounded-full bg-champagneLight"
                      />
                    )}
                  </button>
                );
              })}
            </div>
            <span className="ml-1 whitespace-nowrap text-[10px] font-semibold tabular-nums text-white/80">
              {activeSlide + 1} / {TOTAL_SLIDES}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
