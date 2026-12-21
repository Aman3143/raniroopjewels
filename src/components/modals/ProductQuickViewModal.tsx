"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { Heart, ShoppingBag, Star, X } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { FINISH_COLORS, formatINR } from "@/data/catalog";

export function ProductQuickViewModal() {
  const {
    quickViewProduct,
    closeQuickView,
    addToCart,
    isWishlisted,
    toggleWishlist,
  } = useStore();

  const [selectedFinish, setSelectedFinish] = useState("");
  const [giftWrap, setGiftWrap] = useState(false);
  const [giftNote, setGiftNote] = useState("");
  const [pincode, setPincode] = useState("");
  const [pincodeMsg, setPincodeMsg] = useState<{
    text: string;
    ok: boolean;
  } | null>(null);

  useEffect(() => {
    if (quickViewProduct) {
      setSelectedFinish(quickViewProduct.finishes[0] || "Gold");
      setGiftWrap(false);
      setGiftNote("");
      setPincode("");
      setPincodeMsg(null);
    }
  }, [quickViewProduct]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeQuickView();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [closeQuickView]);

  if (!quickViewProduct) return null;

  const p = quickViewProduct;
  const off = Math.round(((p.mrp - p.price) / p.mrp) * 100);
  const wished = isWishlisted(p.id);

  const handleCheckPincode = (e: React.FormEvent) => {
    e.preventDefault();
    const pin = pincode.trim();
    if (!/^[1-9][0-9]{5}$/.test(pin)) {
      setPincodeMsg({
        text: "Please enter a valid 6-digit Indian PIN code.",
        ok: false,
      });
      return;
    }
    const days = pin.startsWith("40") ? "2–3 days" : "4–6 days";
    setPincodeMsg({
      text: `✓ Deliverable to ${pin} · Estimated arrival in ${days} (COD available).`,
      ok: true,
    });
  };

  const handleAdd = () => {
    addToCart(p, selectedFinish, giftWrap, giftNote, true);
    closeQuickView();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Quick view ${p.name}`}
    >
      <div
        onClick={closeQuickView}
        className="absolute inset-0 bg-obsidian/65 backdrop-blur-[2px]"
      />
      <div className="animate-in-soft relative grid max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white shadow-2xl md:grid-cols-2">
        <button
          type="button"
          onClick={closeQuickView}
          aria-label="Close quick view"
          className="absolute top-3 right-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-obsidian shadow hover:bg-stone-100 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="relative aspect-square bg-obsidian/5 md:aspect-auto">
          <Image
            src={p.img}
            alt={p.name}
            fill
            sizes="(max-width: 768px) 100vw, 400px"
            className="object-cover"
          />
          <span className="absolute top-4 left-4 rounded-full bg-obsidian px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-champagneLight">
            {p.badge}
          </span>
        </div>

        <div className="flex flex-col p-5 sm:p-7">
          <div className="mb-1 flex items-center justify-between gap-2 pr-9 text-[11px] text-stone-500">
            <span className="font-semibold uppercase tracking-widest text-champagne">
              {p.category}
            </span>
            <span className="flex items-center gap-1 font-semibold text-amber-600">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              {p.rating} ({p.reviews} reviews)
            </span>
          </div>

          <h3 className="font-editorial text-2xl leading-tight font-semibold text-obsidian sm:text-3xl">
            {p.name}
          </h3>

          <div className="mt-2.5 flex items-baseline gap-2.5">
            <span className="text-2xl font-bold text-obsidian">
              {formatINR(p.price)}
            </span>
            <span className="text-sm text-stone-400 line-through">
              {formatINR(p.mrp)}
            </span>
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700">
              {off}% OFF
            </span>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-stone-600 sm:text-sm">
            {p.desc}
          </p>

          {/* Finish Selector */}
          <div className="mt-4">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
              Finish:{" "}
              <span className="normal-case text-obsidian">{selectedFinish}</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {p.finishes.map((f) => {
                const active = f === selectedFinish;
                return (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setSelectedFinish(f)}
                    className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition cursor-pointer ${
                      active
                        ? "border-obsidian bg-ivory font-semibold"
                        : "border-stone-200 hover:border-champagne"
                    }`}
                  >
                    <span
                      className="h-3 w-3 rounded-full border border-stone-300"
                      style={{ background: FINISH_COLORS[f] || "#D4AF37" }}
                    />
                    {f}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Gift Wrap Addon */}
          <label className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-xl border border-stone-200 bg-ivory p-3">
            <input
              type="checkbox"
              checked={giftWrap}
              onChange={(e) => setGiftWrap(e.target.checked)}
              className="mt-0.5 accent-obsidian"
            />
            <div className="text-xs">
              <span className="font-semibold text-obsidian">
                Add Signature Gift Wrap (+₹49)
              </span>
              <span className="block text-stone-500">
                Ribboned keepsake box with personalised note card
              </span>
            </div>
          </label>

          {giftWrap && (
            <input
              type="text"
              maxLength={80}
              value={giftNote}
              onChange={(e) => setGiftNote(e.target.value)}
              placeholder="Optional note (e.g., Happy Birthday Riya!)"
              className="mt-2 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs focus:ring-2 focus:ring-champagne/40 focus:outline-none"
            />
          )}

          {/* PIN Code Checker */}
          <div className="mt-4 border-t border-stone-200 pt-4">
            <p className="mb-1.5 text-[11px] font-semibold text-stone-600">
              Check Delivery Date
            </p>
            <form onSubmit={handleCheckPincode} className="flex gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                placeholder="Enter 6-digit PIN (e.g., 400053)"
                className="flex-1 rounded-xl border border-stone-300 px-3 py-2 text-xs focus:ring-2 focus:ring-champagne/40 focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-xl bg-stone-100 px-3.5 py-2 text-xs font-semibold text-obsidian transition hover:bg-stone-200 cursor-pointer"
              >
                Check
              </button>
            </form>
            {pincodeMsg && (
              <p
                className={`mt-1.5 text-[11px] ${
                  pincodeMsg.ok
                    ? "font-medium text-emerald-700"
                    : "text-rose-600"
                }`}
              >
                {pincodeMsg.text}
              </p>
            )}
          </div>

          <div className="mt-auto flex gap-2.5 pt-5">
            <button
              type="button"
              onClick={handleAdd}
              className="flex flex-1 items-center justify-center gap-2 rounded-full bg-obsidian py-3 text-sm font-semibold text-white transition hover:bg-tealDeep cursor-pointer"
            >
              <ShoppingBag className="h-4 w-4 text-champagneLight" />
              Add to Bag
            </button>
            <button
              type="button"
              onClick={() => toggleWishlist(p.id)}
              aria-label="Toggle wishlist"
              className="flex w-12 items-center justify-center rounded-full border border-stone-300 transition hover:border-rose-300 hover:bg-rose-50 cursor-pointer"
            >
              <Heart
                className={`h-4 w-4 ${
                  wished ? "fill-rose-500 text-rose-500" : "text-stone-700"
                }`}
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
