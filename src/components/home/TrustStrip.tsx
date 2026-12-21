import React from "react";
import { Gift, RefreshCw, Sparkles, Truck } from "lucide-react";

const PILLARS = [
  {
    icon: Sparkles,
    title: "Skin-Safe Polish",
    subtitle: "Lightweight daily wear",
  },
  {
    icon: Gift,
    title: "Signature Gift Box",
    subtitle: "Ready for birthdays & weddings",
  },
  {
    icon: Truck,
    title: "Pan-India Delivery",
    subtitle: "Free shipping ₹599+",
  },
  {
    icon: RefreshCw,
    title: "7-Day Easy Exchange",
    subtitle: "Hassle-free support",
  },
];

export function TrustStrip() {
  return (
    <section className="border-b border-stone-200/80 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-4 text-center sm:text-left lg:grid-cols-4">
          {PILLARS.map(({ icon: Icon, title, subtitle }) => (
            <div
              key={title}
              className="flex items-center justify-center gap-2.5 sm:justify-start"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-stone-200 bg-ivory">
                <Icon className="h-4 w-4 text-champagne" />
              </div>
              <div>
                <p className="text-xs font-semibold text-obsidian">{title}</p>
                <p className="text-[11px] text-stone-500">{subtitle}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
