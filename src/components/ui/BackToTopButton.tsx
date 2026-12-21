"use client";

import React, { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";

export function BackToTopButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 480);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      aria-label="Back to top"
      className="fixed right-4 bottom-4 sm:right-5 sm:bottom-5 z-30 flex h-11 w-11 items-center justify-center rounded-full border border-champagne/70 bg-espresso text-ivory shadow-[0_8px_24px_rgba(35,31,29,0.28)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-burnished cursor-pointer"
    >
      <ArrowUp className="h-4 w-4" />
    </button>
  );
}
