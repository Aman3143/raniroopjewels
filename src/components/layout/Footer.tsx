"use client";

import React from "react";
import Image from "next/image";
import { useStore } from "@/context/StoreContext";

const FOOTER_CATS = ["Rings", "Pendants", "Necklaces", "Earrings", "Bracelets", "Gift Boxes"];

export function Footer() {
  const { selectCategoryAndScroll, setIsHamperModalOpen, showToast } = useStore();
  const year = new Date().getFullYear();

  return (
    <footer className="bg-obsidian pt-12 pb-8 text-stone-300">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 border-b border-white/10 pb-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand Column */}
          <div>
            <div className="flex items-center gap-3">
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full bg-ivory p-1.5">
                <Image
                  src="/images/logo-rani-roop.png"
                  alt="Rani Roop Ornaments"
                  fill
                  sizes="56px"
                  className="object-contain p-1 mix-blend-multiply"
                />
              </div>
              <div className="leading-none">
                <span className="font-editorial block text-2xl font-bold tracking-[0.06em] text-white">
                  RANI ROOP
                </span>
                <span className="mt-1 block text-[10px] font-semibold uppercase tracking-[0.28em] text-champagneLight">
                  Ornaments
                </span>
              </div>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-stone-400">
              Everyday luxury fashion jewellery, anti-tarnish essentials,
              curated Lavender gift boxes, and bespoke wedding return hampers
              crafted for pan-India gifting.
            </p>
          </div>

          {/* Shop Categories */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-champagneLight">
              Shop Jewellery
            </h3>
            <ul className="mt-4 space-y-2 text-xs">
              {FOOTER_CATS.map((cat) => (
                <li key={cat}>
                  <button
                    type="button"
                    onClick={() => selectCategoryAndScroll(cat)}
                    className="transition hover:text-white cursor-pointer"
                  >
                    {cat}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Gifting & Occasions */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-champagneLight">
              Gifting &amp; Bulk
            </h3>
            <ul className="mt-4 space-y-2 text-xs">
              <li>
                <button
                  type="button"
                  onClick={() => selectCategoryAndScroll("Gift Boxes")}
                  className="transition hover:text-white cursor-pointer"
                >
                  Lavender Delight Gift Box
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setIsHamperModalOpen(true)}
                  className="transition hover:text-white cursor-pointer"
                >
                  Wedding Return Gift Hampers
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => selectCategoryAndScroll("Sets")}
                  className="transition hover:text-white cursor-pointer"
                >
                  4-Piece Festive Jewellery Sets
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => selectCategoryAndScroll("all", "under249")}
                  className="transition hover:text-white cursor-pointer"
                >
                  Pocket-Friendly Under ₹249
                </button>
              </li>
            </ul>
          </div>

          {/* Customer Care */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-champagneLight">
              Customer Care
            </h3>
            <ul className="mt-4 space-y-2 text-xs">
              <li>
                <button
                  type="button"
                  onClick={() =>
                    showToast("Free pan-India shipping above ₹599 (₹49 below).")
                  }
                  className="transition hover:text-white cursor-pointer"
                >
                  Shipping Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() =>
                    showToast("7-day easy exchange for damaged or wrong items.")
                  }
                  className="transition hover:text-white cursor-pointer"
                >
                  7-Day Easy Exchange
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() =>
                    showToast(
                      "Active codes: SPARKLE10 (10% off) · GIFT50 (₹50 off)"
                    )
                  }
                  className="transition hover:text-white cursor-pointer"
                >
                  Active Offer Codes
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setIsHamperModalOpen(true)}
                  className="transition hover:text-white cursor-pointer"
                >
                  Bulk Order Enquiry
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-6 flex flex-col items-center justify-between gap-3 pb-16 text-[11px] text-stone-400 sm:flex-row sm:pb-0">
          <p>&copy; {year} Rani Roop Ornaments. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-2">
            {["UPI", "Visa", "Mastercard", "RuPay", "COD"].map((m) => (
              <span
                key={m}
                className="rounded-md border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-stone-300"
              >
                {m}
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
