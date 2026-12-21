"use client";

import React, { useState, useEffect } from "react";
import { X } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatINR } from "@/data/catalog";

export function HamperQuoteModal() {
  const { isHamperModalOpen, setIsHamperModalOpen, showToast } = useStore();

  const [qty, setQty] = useState(50);
  const [budget, setBudget] = useState(449);
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsHamperModalOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [setIsHamperModalOpen]);

  if (!isHamperModalOpen) return null;

  const estimate = Math.max(10, qty || 0) * budget;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsHamperModalOpen(false);
    setName("");
    setDate("");
    setNotes("");
    showToast("Bulk hamper inquiry saved! Team will contact you shortly.", "success");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Custom wedding hamper enquiry"
    >
      <div
        onClick={() => setIsHamperModalOpen(false)}
        className="absolute inset-0 bg-obsidian/65 backdrop-blur-[2px]"
      />
      <div className="animate-in-soft relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-7">
        <button
          type="button"
          onClick={() => setIsHamperModalOpen(false)}
          aria-label="Close hamper inquiry"
          className="absolute top-4 right-4 rounded-full p-2 text-stone-600 hover:bg-stone-100 cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-champagne/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-obsidian">
          Wedding &amp; Event Gifting
        </span>
        <h3 className="font-editorial mt-2 text-3xl font-semibold text-obsidian">
          Custom Return Gift Hampers
        </h3>
        <p className="mt-1 text-xs text-stone-500">
          Starting at ₹299 per hamper. Tell us your event details for a tailored
          quote.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="hamperQty"
                className="mb-1 block text-[11px] font-semibold text-stone-600"
              >
                Quantity
              </label>
              <input
                id="hamperQty"
                type="number"
                min={10}
                max={1000}
                value={qty}
                onChange={(e) => setQty(Number(e.target.value))}
                required
                className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm focus:ring-2 focus:ring-champagne/40 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="hamperBudget"
                className="mb-1 block text-[11px] font-semibold text-stone-600"
              >
                Budget / Hamper
              </label>
              <select
                id="hamperBudget"
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm focus:ring-2 focus:ring-champagne/40 focus:outline-none"
              >
                <option value={299}>Classic · ₹299</option>
                <option value={449}>Royal Velvet · ₹449</option>
                <option value={599}>Luxe Box · ₹599</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-champagne/40 bg-ivory p-3 text-xs">
            <span className="text-stone-600">
              Estimated Total (before bulk discount):
            </span>
            <span className="text-sm font-bold text-obsidian">
              {formatINR(estimate)}
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="hamperName"
                className="mb-1 block text-[11px] font-semibold text-stone-600"
              >
                Your Name
              </label>
              <input
                id="hamperName"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Priya Sharma"
                className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm focus:ring-2 focus:ring-champagne/40 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="hamperDate"
                className="mb-1 block text-[11px] font-semibold text-stone-600"
              >
                Event Date
              </label>
              <input
                id="hamperDate"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm focus:ring-2 focus:ring-champagne/40 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="hamperNotes"
              className="mb-1 block text-[11px] font-semibold text-stone-600"
            >
              Theme / Customisation Notes
            </label>
            <textarea
              id="hamperNotes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="E.g., pastel lavender theme, gold pendant + earrings inside..."
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:ring-2 focus:ring-champagne/40 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-full bg-obsidian py-3 text-sm font-semibold text-white transition hover:bg-tealDeep cursor-pointer"
          >
            Submit Hamper Request
          </button>
        </form>
      </div>
    </div>
  );
}
