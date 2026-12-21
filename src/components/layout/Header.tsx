"use client";

import React, { useState, useRef, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import {
  Gift,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { ALL_FILTER_CATS, formatINR } from "@/data/catalog";

export function Header() {
  const {
    currentUser,
    allProducts,
    category,
    search,
    setSearch,
    cartCount,
    wishlistIds,
    resetFilters,
    selectCategoryAndScroll,
    setIsCartOpen,
    setIsWishlistOpen,
    isMobileMenuOpen,
    setIsMobileMenuOpen,
    setIsHamperModalOpen,
    openQuickView,
  } = useStore();

  const router = useRouter();
  const pathname = usePathname();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (
        searchBoxRef.current &&
        !searchBoxRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDropdownOpen(false);
        setIsMobileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [setIsMobileMenuOpen]);

  const handleGoHome = () => {
    resetFilters();
    if (pathname !== "/") {
      router.push("/");
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleNavCategory = (cat: string) => {
    if (pathname !== "/") {
      selectCategoryAndScroll(cat);
      router.push("/#catalogSection");
    } else {
      selectCategoryAndScroll(cat);
    }
  };

  const handleUnder249 = () => {
    if (pathname !== "/") {
      selectCategoryAndScroll("all", "under249");
      router.push("/#catalogSection");
    } else {
      selectCategoryAndScroll("all", "under249");
    }
  };

  const trimmed = search.trim().toLowerCase();
  const searchMatches = trimmed
    ? allProducts.filter(
        (p) =>
          p.name.toLowerCase().includes(trimmed) ||
          p.category.toLowerCase().includes(trimmed)
      ).slice(0, 5)
    : [];

  return (
    <>
      <header className="glass-nav sticky top-0 z-40 border-b border-stone-200/80">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-3 sm:h-[76px] sm:gap-6">
            {/* Mobile Menu Button */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Open menu"
              className="-ml-2 p-2 text-obsidian transition hover:text-champagne lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Official Rani Roop Ornaments Logo + Brand Wordmark */}
            <button
              type="button"
              onClick={handleGoHome}
              className="group flex shrink-0 items-center gap-2.5 text-left cursor-pointer"
            >
              <div className="relative h-12 w-12 shrink-0 overflow-hidden sm:h-14 sm:w-14">
                <Image
                  src="/images/logo-rani-roop.png"
                  alt="Rani Roop Ornaments"
                  fill
                  priority
                  sizes="56px"
                  className="object-contain mix-blend-multiply transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="leading-none">
                <span className="font-editorial block text-lg font-bold tracking-[0.06em] text-obsidian sm:text-2xl">
                  RANI ROOP
                </span>
                <span className="mt-0.5 block text-[9px] font-semibold uppercase tracking-[0.26em] text-champagne">
                  Ornaments
                </span>
              </div>
            </button>

            {/* Desktop Search Bar */}
            <div
              ref={searchBoxRef}
              className="relative hidden max-w-lg flex-1 md:flex"
            >
              <div className="relative w-full">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  type="search"
                  value={search}
                  onFocus={() => setDropdownOpen(true)}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setDropdownOpen(true);
                  }}
                  placeholder="Search solitaire rings, clover necklaces, gift boxes..."
                  className="w-full rounded-full border border-stone-200 bg-stone-100/90 py-2.5 pr-4 pl-10 text-sm text-obsidian placeholder:text-stone-400 transition focus:bg-white focus:ring-2 focus:ring-champagne/40 focus:outline-none"
                />
              </div>

              {dropdownOpen && trimmed.length > 0 && (
                <div className="absolute top-full right-0 left-0 z-50 mt-2 max-h-80 overflow-y-auto rounded-2xl border border-stone-200 bg-white shadow-xl">
                  {searchMatches.length === 0 ? (
                    <div className="p-4 text-center text-xs text-stone-500">
                      No designs match &ldquo;{search}&rdquo;
                    </div>
                  ) : (
                    searchMatches.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setDropdownOpen(false);
                          openQuickView(p.id);
                        }}
                        className="flex w-full items-center gap-3 border-b border-stone-100 p-3 text-left transition last:border-0 hover:bg-ivory cursor-pointer"
                      >
                        <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-stone-100">
                          <Image
                            src={p.img}
                            alt={p.name}
                            fill
                            sizes="40px"
                            className="object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-obsidian">
                            {p.name}
                          </p>
                          <p className="text-[11px] text-stone-500">
                            {p.category}
                          </p>
                        </div>
                        <span className="text-xs font-bold text-obsidian">
                          {formatINR(p.price)}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Utility Actions */}
            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              <button
                type="button"
                onClick={() => setIsHamperModalOpen(true)}
                className="hidden items-center gap-1.5 whitespace-nowrap rounded-full border border-champagne/50 bg-champagne/10 px-3 py-2 text-xs font-semibold text-obsidian transition hover:bg-champagne/20 xl:inline-flex cursor-pointer"
              >
                <Gift className="h-3.5 w-3.5 text-champagne" />
                Bulk Hampers
              </button>

              <Link
                href={currentUser ? "/account" : "/login"}
                aria-label={currentUser ? "My Account" : "Sign In"}
                className="relative rounded-full p-2.5 text-obsidian transition hover:bg-stone-100"
              >
                <User className="h-5 w-5" />
              </Link>

              <button
                type="button"
                onClick={() => setIsWishlistOpen(true)}
                aria-label={`Open wishlist (${wishlistIds.length} saved)`}
                className="relative rounded-full p-2.5 text-obsidian transition hover:bg-stone-100 cursor-pointer"
              >
                <Heart className="h-5 w-5" />
                {wishlistIds.length > 0 && (
                  <span className="absolute top-1 right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                    {wishlistIds.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsCartOpen(true)}
                aria-label={`Open shopping bag (${cartCount} items)`}
                className="relative flex items-center gap-2 rounded-full bg-obsidian py-2 pr-3 pl-2.5 text-white transition hover:bg-tealDeep cursor-pointer"
              >
                <ShoppingBag className="h-4 w-4 text-champagneLight" />
                <span className="hidden text-xs font-semibold sm:inline">
                  Bag
                </span>
                <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-champagne px-1 text-[10px] font-bold text-obsidian">
                  {cartCount}
                </span>
              </button>
            </div>
          </div>

          {/* Mobile Search */}
          <div className="relative pb-3 md:hidden">
            <div className="relative w-full">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search rings, pendants, gift boxes..."
                className="w-full rounded-full border border-stone-200 bg-stone-100 py-2 pr-4 pl-10 text-sm text-obsidian placeholder:text-stone-400 transition focus:bg-white focus:ring-2 focus:ring-champagne/40 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Secondary Category Nav (Desktop) */}
        <nav
          aria-label="Product categories"
          className="hidden border-t border-stone-200/70 bg-white/90 lg:block"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <ul className="flex items-center justify-center gap-5 py-2.5 text-[12px] font-medium tracking-wide text-stone-700 xl:gap-6 whitespace-nowrap">
              {ALL_FILTER_CATS.map((cat) => {
                const active = category === cat;
                return (
                  <li key={cat}>
                    <button
                      type="button"
                      onClick={() => handleNavCategory(cat)}
                      className={`border-b-2 pb-0.5 transition cursor-pointer ${
                        active
                          ? "border-champagne font-semibold text-obsidian"
                          : "border-transparent hover:text-obsidian"
                      }`}
                    >
                      {cat === "all" ? "All Jewellery" : cat}
                    </button>
                  </li>
                );
              })}
              <li>
                <button
                  type="button"
                  onClick={handleUnder249}
                  className="font-semibold text-tealSoft transition hover:text-champagne cursor-pointer"
                >
                  Pocket Friendly
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setIsHamperModalOpen(true)}
                  className="font-semibold text-champagne transition hover:text-obsidian cursor-pointer"
                >
                  Wedding Hampers
                </button>
              </li>
            </ul>
          </div>
        </nav>
      </header>

      {/* Mobile Slide Drawer Menu (rendered outside sticky header so backdrop-blur never clips it) */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile menu"
        >
          <div
            onClick={() => setIsMobileMenuOpen(false)}
            className="absolute inset-0 bg-obsidian/50 backdrop-blur-[2px]"
          />
          <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-stone-200 p-4">
              <div className="flex items-center gap-2">
                <div className="relative h-9 w-9 overflow-hidden">
                  <Image
                    src="/images/logo-rani-roop.png"
                    alt="Rani Roop Ornaments"
                    fill
                    sizes="36px"
                    className="object-contain mix-blend-multiply"
                  />
                </div>
                <span className="font-editorial text-xl font-bold tracking-wider text-obsidian">
                  RANI ROOP
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                aria-label="Close menu"
                className="rounded-full p-1.5 hover:bg-stone-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-1.5 overflow-y-auto p-4">
              <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-widest text-stone-400">
                Shop Categories
              </p>
              <div className="space-y-1">
                {ALL_FILTER_CATS.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => handleNavCategory(cat)}
                    className={`w-full rounded-xl px-3 py-2 text-left text-sm transition cursor-pointer ${
                      category === cat
                        ? "bg-obsidian font-semibold text-white"
                        : "text-obsidian hover:bg-ivory"
                    }`}
                  >
                    {cat === "all" ? "All Jewellery" : cat}
                  </button>
                ))}
              </div>

              <div className="mt-4 space-y-2 border-t border-stone-200 pt-4">
                <button
                  type="button"
                  onClick={handleUnder249}
                  className="flex w-full items-center justify-between rounded-xl bg-tealDeep/5 px-3 py-2.5 text-left text-sm font-semibold text-tealDeep cursor-pointer"
                >
                  <span>Under ₹249 Finds</span>
                  <Sparkles className="h-4 w-4 text-champagne" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    setIsHamperModalOpen(true);
                  }}
                  className="flex w-full items-center justify-between rounded-xl bg-champagne/15 px-3 py-2.5 text-left text-sm font-semibold text-obsidian cursor-pointer"
                >
                  <span>Wedding Return Hampers</span>
                  <Gift className="h-4 w-4 text-champagne" />
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
