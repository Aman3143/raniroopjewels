"use client";

import React, { useState } from "react";
import { useStore } from "@/context/StoreContext";

export function NewsletterBanner() {
  const { showToast } = useStore();
  const [email, setEmail] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setEmail("");
    showToast("Welcome! Use code SPARKLE10 at checkout.", "success");
  };

  return (
    <section className="border-t border-stone-200/80 bg-cream py-12">
      <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
        <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-champagne">
          Join the Inner Circle
        </p>
        <h2 className="font-editorial text-3xl font-semibold text-obsidian sm:text-4xl">
          Get Extra 10% Off Your First Order
        </h2>
        <p className="mt-2 text-sm text-stone-600">
          Early drops, festive gift boxes, and exclusive subscriber codes—never
          spam.
        </p>
        <form
          onSubmit={handleSubmit}
          className="mx-auto mt-6 flex max-w-md flex-col items-stretch gap-2.5 sm:flex-row sm:items-center"
        >
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email address"
            aria-label="Email address"
            className="flex-1 rounded-full border border-stone-300 bg-white px-4 py-3 text-sm focus:ring-2 focus:ring-champagne/50 focus:outline-none"
          />
          <button
            type="submit"
            className="shrink-0 rounded-full bg-obsidian px-6 py-3 text-sm font-semibold text-white transition hover:bg-tealDeep cursor-pointer"
          >
            Unlock Code
          </button>
        </form>
      </div>
    </section>
  );
}
