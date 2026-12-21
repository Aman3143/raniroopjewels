"use client";

import React, { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { PROMOS } from "@/data/catalog";

export function AnnouncementBar() {
  const [promoIndex, setPromoIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setPromoIndex((prev) => (prev + 1) % PROMOS.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, []);

  const current = PROMOS[promoIndex];

  return (
    <div className="bg-obsidian px-3 py-2 text-[11px] text-white sm:text-xs">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2">
        <button
          type="button"
          onClick={() =>
            setPromoIndex((prev) => (prev - 1 + PROMOS.length) % PROMOS.length)
          }
          aria-label="Previous offer"
          className="shrink-0 p-1 text-white/70 transition hover:text-champagneLight cursor-pointer"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>

        <p className="truncate text-center font-medium tracking-wide">
          {current.prefix}
          <span className="font-semibold text-champagneLight">
            {current.highlight}
          </span>
          {current.suffix}
        </p>

        <button
          type="button"
          onClick={() => setPromoIndex((prev) => (prev + 1) % PROMOS.length)}
          aria-label="Next offer"
          className="shrink-0 p-1 text-white/70 transition hover:text-champagneLight cursor-pointer"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
