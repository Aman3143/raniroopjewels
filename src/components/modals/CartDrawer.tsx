"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { AlertTriangle, ShoppingBag, Tag, Trash2, X } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { FREE_SHIPPING_THRESHOLD, formatINR } from "@/data/catalog";

export function CartDrawer() {
  const {
    cart,
    cartCount,
    cartGiftNote,
    cartGiftWrap,
    coupon,
    stockIssues,
    cartTotals,
    isCartOpen,
    setIsCartOpen,
    updateCartQty,
    removeCartItem,
    applyCouponCode,
    removeCoupon,
  } = useStore();

  const [couponInput, setCouponInput] = useState("");

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsCartOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [setIsCartOpen]);

  if (!isCartOpen) return null;

  const { subtotal, giftWrap, discount, shipping, total, remainingForFreeShipping } =
    cartTotals;
  const freeUnlocked = remainingForFreeShipping === 0 && cart.length > 0;
  const progressPct = Math.min(
    100,
    Math.round(
      ((FREE_SHIPPING_THRESHOLD - remainingForFreeShipping) /
        FREE_SHIPPING_THRESHOLD) *
        100
    )
  );

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await applyCouponCode(couponInput)) {
      setCouponInput("");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag"
    >
      <div
        onClick={() => setIsCartOpen(false)}
        className="absolute inset-0 bg-obsidian/55 backdrop-blur-[2px]"
      />
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-champagne" />
            <h2 className="font-editorial text-2xl font-semibold text-obsidian">
              Your Bag
            </h2>
            <span className="rounded-full bg-ivory px-2 py-0.5 text-xs font-medium text-stone-600">
              {cartCount} {cartCount === 1 ? "item" : "items"}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            aria-label="Close bag"
            className="rounded-full p-1.5 text-stone-500 hover:bg-stone-100 hover:text-obsidian cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Free Shipping Progress Bar */}
        <div className="border-b border-stone-200 bg-ivory px-5 py-3">
          <p className="text-xs text-stone-600">
            {freeUnlocked ? (
              <>
                You unlocked{" "}
                <span className="font-bold text-emerald-700">FREE Shipping</span>!
              </>
            ) : (
              <>
                Add{" "}
                <span className="font-bold text-obsidian">
                  {formatINR(remainingForFreeShipping)}
                </span>{" "}
                more for{" "}
                <span className="font-semibold text-emerald-700">
                  FREE Shipping
                </span>
              </>
            )}
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-stone-200">
            <div
              className="shimmer-bar h-full rounded-full transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Stock Issues Banner (if any) */}
        {stockIssues.length > 0 && (
          <div className="border-b border-rose-200 bg-rose-50 px-5 py-2.5 text-xs text-rose-800">
            <div className="flex items-center gap-1.5 font-semibold">
              <AlertTriangle className="h-3.5 w-3.5" />
              Please review stock availability before checkout
            </div>
          </div>
        )}

        {/* Items */}
        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {cart.length === 0 ? (
            <div className="py-12 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-ivory">
                <ShoppingBag className="h-5 w-5 text-stone-400" />
              </div>
              <p className="font-editorial text-2xl font-semibold text-obsidian">
                Your bag is empty
              </p>
              <p className="mt-1 text-xs text-stone-500">
                Add a pendant, ring or gift box to begin.
              </p>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.itemId}
                className="flex gap-3 rounded-2xl border border-stone-200/80 bg-ivory/70 p-3"
              >
                <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-obsidian/5">
                  <Image
                    src={item.img}
                    alt={item.name}
                    fill
                    sizes="80px"
                    className="object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="line-clamp-2 text-xs leading-snug font-semibold text-obsidian">
                      {item.name}
                    </h4>
                    <button
                      type="button"
                      onClick={() => removeCartItem(item.itemId)}
                      aria-label="Remove item"
                      className="shrink-0 p-0.5 text-stone-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="mt-0.5 text-[11px] text-stone-500">
                    {item.finish}
                    {cartGiftWrap ? " · Gift Wrap (+₹49)" : ""}
                  </p>
                  {!item.isAvailable && (
                    <p className="mt-0.5 text-[10px] font-semibold text-rose-700">
                      Currently unavailable
                    </p>
                  )}
                  <div className="mt-2 flex items-center justify-between">
                    <div className="inline-flex items-center rounded-full border border-stone-300 bg-white">
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQty(item.itemId, item.quantity - 1)
                        }
                        aria-label="Decrease quantity"
                        className="flex h-6 w-6 items-center justify-center text-stone-700 hover:text-obsidian cursor-pointer"
                      >
                        −
                      </button>
                      <span className="px-2 text-xs font-semibold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQty(item.itemId, item.quantity + 1)
                        }
                        aria-label="Increase quantity"
                        className="flex h-6 w-6 items-center justify-center text-stone-700 hover:text-obsidian cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                    <span className="text-xs font-bold text-obsidian">
                      {formatINR(item.lineTotalINR)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
          {cartGiftNote && cart.length > 0 && (
            <div className="rounded-xl border border-purple-200 bg-blush px-3 py-2 text-[11px] text-purple-900">
              <span className="font-semibold">Gift Note:</span> &ldquo;{cartGiftNote}&rdquo;
            </div>
          )}
        </div>

        {/* Footer Totals & Coupon */}
        <div className="border-t border-stone-200 bg-white px-5 py-4">
          <form onSubmit={handleApplyCoupon} className="mb-3 flex gap-2">
            <input
              type="text"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value)}
              placeholder="Coupon code (SPARKLE10 or GIFT50)"
              className="flex-1 rounded-full border border-stone-300 px-3.5 py-2 text-xs focus:ring-2 focus:ring-champagne/40 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-full bg-stone-100 px-4 py-2 text-xs font-semibold text-obsidian transition hover:bg-stone-200 cursor-pointer"
            >
              Apply
            </button>
          </form>

          {coupon && discount > 0 && (
            <div className="mb-3 flex items-center justify-between rounded-xl bg-emerald-50 px-3 py-1.5 text-xs text-emerald-800">
              <span className="flex items-center gap-1.5 font-medium">
                <Tag className="h-3.5 w-3.5" />
                {coupon.code} applied (-{formatINR(discount)})
              </span>
              <button
                type="button"
                onClick={removeCoupon}
                className="text-[11px] font-semibold underline cursor-pointer"
              >
                Remove
              </button>
            </div>
          )}

          <div className="space-y-1.5 text-xs text-stone-600">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="font-semibold text-obsidian">
                {formatINR(subtotal)}
              </span>
            </div>
            {giftWrap > 0 && (
              <div className="flex justify-between">
                <span>Signature Gift Wrap</span>
                <span className="font-semibold text-obsidian">
                  {formatINR(giftWrap)}
                </span>
              </div>
            )}
            {discount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Coupon Discount</span>
                <span className="font-semibold">-{formatINR(discount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Shipping</span>
              <span className="font-semibold text-obsidian">
                {shipping === 0 ? "FREE" : formatINR(shipping)}
              </span>
            </div>
            <div className="flex justify-between border-t border-stone-200 pt-2 text-sm font-bold text-obsidian">
              <span>Total</span>
              <span>{formatINR(total)}</span>
            </div>
          </div>

          {cart.length === 0 || stockIssues.length > 0 ? (
            <button
              type="button"
              disabled
              className="mt-4 w-full rounded-full bg-obsidian py-3 text-sm font-semibold text-white opacity-50 cursor-not-allowed"
            >
              Proceed to Checkout
            </button>
          ) : (
            <Link
              href="/checkout"
              onClick={() => setIsCartOpen(false)}
              className="mt-4 flex w-full items-center justify-center rounded-full bg-obsidian py-3 text-sm font-semibold text-white transition hover:bg-tealDeep"
            >
              Proceed to Checkout
            </Link>
          )}
        </div>
      </aside>
    </div>
  );
}
