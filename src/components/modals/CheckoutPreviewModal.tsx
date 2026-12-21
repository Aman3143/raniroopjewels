"use client";

import React, { useState, useEffect } from "react";
import { Check, X } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatINR } from "@/data/catalog";

export function CheckoutPreviewModal() {
  const {
    isCheckoutModalOpen,
    setIsCheckoutModalOpen,
    cartTotals,
    clearCart,
  } = useStore();

  const [payMethod, setPayMethod] = useState<"UPI" | "Card" | "COD">("UPI");
  const [confirmedId, setConfirmedId] = useState<string | null>(null);

  useEffect(() => {
    if (isCheckoutModalOpen) {
      setConfirmedId(null);
    }
  }, [isCheckoutModalOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsCheckoutModalOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [setIsCheckoutModalOpen]);

  if (!isCheckoutModalOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const orderId = "RRJ-" + Math.floor(100000 + Math.random() * 900000);
    setConfirmedId(orderId);
    clearCart();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Demo checkout preview"
    >
      <div
        onClick={() => setIsCheckoutModalOpen(false)}
        className="absolute inset-0 bg-obsidian/65 backdrop-blur-[2px]"
      />
      <div className="animate-in-soft relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-7">
        <button
          type="button"
          onClick={() => setIsCheckoutModalOpen(false)}
          aria-label="Close checkout"
          className="absolute top-4 right-4 rounded-full p-2 text-stone-600 hover:bg-stone-100 cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        {confirmedId ? (
          <div className="py-4 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <Check className="h-7 w-7" />
            </div>
            <h3 className="font-editorial text-3xl font-semibold text-obsidian">
              Demo Order Preview Confirmed
            </h3>
            <p className="mt-1 text-xs text-stone-500">
              UI preview only — live Razorpay UPI/Card checkout connects in Phase
              4.
            </p>
            <p className="mt-3 inline-block rounded-full border border-stone-200 bg-ivory px-3.5 py-1.5 font-mono text-xs font-semibold text-obsidian">
              Reference: {confirmedId}
            </p>
            <button
              type="button"
              onClick={() => setIsCheckoutModalOpen(false)}
              className="mt-6 w-full rounded-full bg-obsidian py-3 text-sm font-semibold text-white transition hover:bg-tealDeep cursor-pointer"
            >
              Continue Shopping
            </button>
          </div>
        ) : (
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-champagne">
              Demo Checkout Preview (No Real Charge)
            </p>
            <h3 className="font-editorial mt-1 text-3xl font-semibold text-obsidian">
              Complete Your Order
            </h3>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              <div>
                <label
                  htmlFor="custName"
                  className="mb-1 block text-[11px] font-semibold text-stone-600"
                >
                  Full Name
                </label>
                <input
                  id="custName"
                  type="text"
                  required
                  placeholder="Ananya Verma"
                  className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm focus:ring-2 focus:ring-champagne/40 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="custPhone"
                  className="mb-1 block text-[11px] font-semibold text-stone-600"
                >
                  Mobile Number
                </label>
                <input
                  id="custPhone"
                  type="tel"
                  required
                  placeholder="9876543210"
                  className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm focus:ring-2 focus:ring-champagne/40 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="custAddress"
                  className="mb-1 block text-[11px] font-semibold text-stone-600"
                >
                  Delivery City / PIN
                </label>
                <input
                  id="custAddress"
                  type="text"
                  required
                  placeholder="Andheri West, Mumbai - 400053"
                  className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm focus:ring-2 focus:ring-champagne/40 focus:outline-none"
                />
              </div>

              <div className="pt-1">
                <p className="mb-2 text-[11px] font-semibold text-stone-600">
                  Payment Method (Preview)
                </p>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  {(["UPI", "Card", "COD"] as const).map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPayMethod(method)}
                      className={`rounded-xl border py-2.5 font-semibold transition cursor-pointer ${
                        payMethod === method
                          ? "border-obsidian bg-ivory text-obsidian"
                          : "border-stone-300 text-stone-600 hover:border-champagne"
                      }`}
                    >
                      {method}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-stone-200 bg-ivory p-3 text-sm">
                <span className="text-stone-600">Payable Amount</span>
                <span className="text-lg font-bold text-obsidian">
                  {formatINR(cartTotals.total)}
                </span>
              </div>

              <button
                type="submit"
                className="w-full rounded-full bg-obsidian py-3 text-sm font-semibold text-white transition hover:bg-tealDeep cursor-pointer"
              >
                Place Demo Order
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
