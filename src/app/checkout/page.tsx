"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Gift,
  Lock,
  MapPin,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { addressSchema } from "@/lib/validation/auth";

interface SavedAddress {
  id: string;
  label: string | null;
  fullName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

interface CreatedOrderResponse {
  idempotentReplay: boolean;
  order: {
    id: string;
    orderNumber: string;
    status: string;
    paymentStatus: string;
    totalINR: number;
    subtotalINR: number;
    shippingINR: number;
    discountINR: number;
  };
  razorpay: {
    mode: "TEST";
    configured: boolean;
    keyId: string | null;
    razorpayOrderId: string | null;
    amountInPaise: number;
    currency: string;
  };
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
    };
  }
}

export default function CheckoutPage() {
  const {
    currentUser,
    cart,
    cartTotals,
    coupon,
    cartGiftWrap,
    cartGiftNote,
    clearCart,
  } = useStore();
  const { subtotal, discount, shipping, total } = cartTotals;

  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>("new");
  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    pincode: "",
    customerEmail: "",
  });

  const [idempotencyKey] = useState<string>(() =>
    typeof crypto !== "undefined" && crypto.randomUUID
      ? `chk_${crypto.randomUUID()}`
      : `chk_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orderResult, setOrderResult] = useState<CreatedOrderResponse | null>(
    null
  );
  const [verifiedMessage, setVerifiedMessage] = useState<string | null>(null);

  const loadAddresses = useCallback(async () => {
    if (!currentUser) return;
    const res = await fetch("/api/account/addresses");
    if (res.ok) {
      const data = await res.json();
      const list: SavedAddress[] = data.addresses ?? [];
      setAddresses(list);
      const def = list.find((a) => a.isDefault) ?? list[0];
      if (def) setSelectedAddressId(def.id);
    }
  }, [currentUser]);

  useEffect(() => {
    loadAddresses();
    if (currentUser?.email) {
      setForm((prev) => ({
        ...prev,
        customerEmail: prev.customerEmail || currentUser.email,
        fullName: prev.fullName || currentUser.name,
      }));
    }
  }, [currentUser, loadAddresses]);

  const loadRazorpayScript = (): Promise<boolean> =>
    new Promise((resolve) => {
      if (typeof window !== "undefined" && window.Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (selectedAddressId === "new") {
      const addrCheck = addressSchema.safeParse({
        fullName: form.fullName,
        phone: form.phone,
        line1: form.addressLine1,
        line2: form.addressLine2 || undefined,
        city: form.city,
        state: form.state,
        pincode: form.pincode,
      });
      if (!addrCheck.success) {
        setError(
          addrCheck.error.issues[0]?.message ??
            "Please enter a valid Indian delivery address."
        );
        return;
      }
    }

    setSubmitting(true);

    try {
      const payload: Record<string, unknown> = {
        idempotencyKey,
        couponCode: coupon?.code,
        giftWrap: cartGiftWrap,
        giftNote: cartGiftNote ?? undefined,
      };

      if (selectedAddressId !== "new") {
        payload.addressId = selectedAddressId;
      } else {
        payload.shippingAddress = {
          fullName: form.fullName,
          phone: form.phone,
          line1: form.addressLine1,
          line2: form.addressLine2 || undefined,
          city: form.city,
          state: form.state,
          pincode: form.pincode,
        };
      }
      if (form.customerEmail) {
        payload.customerEmail = form.customerEmail;
      }

      const res = await fetch("/api/checkout/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to create checkout order.");
        return;
      }

      const created = data as CreatedOrderResponse;
      setOrderResult(created);

      // Launch Razorpay Test Mode modal if test keys are configured
      if (
        created.razorpay.configured &&
        created.razorpay.keyId &&
        created.razorpay.razorpayOrderId
      ) {
        const loaded = await loadRazorpayScript();
        if (!loaded || !window.Razorpay) {
          setError(
            "Razorpay Checkout script could not load. Your order is saved as PENDING_PAYMENT."
          );
          return;
        }

        const rzp = new window.Razorpay({
          key: created.razorpay.keyId,
          amount: created.razorpay.amountInPaise,
          currency: created.razorpay.currency,
          name: "Rani Roop Ornaments (Test Mode)",
          description: `Order ${created.order.orderNumber}`,
          order_id: created.razorpay.razorpayOrderId,
          prefill: {
            name: currentUser?.name ?? form.fullName,
            email: currentUser?.email ?? form.customerEmail,
            contact: form.phone,
          },
          theme: { color: "#0B1D22" },
          handler: async (response: {
            razorpay_order_id: string;
            razorpay_payment_id: string;
            razorpay_signature: string;
          }) => {
            const verifyRes = await fetch("/api/payments/razorpay/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                orderNumber: created.order.orderNumber,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              }),
            });
            const verifyData = await verifyRes.json();
            if (verifyRes.ok) {
              setVerifiedMessage(
                `Payment verified! Order ${created.order.orderNumber} is ${verifyData.orderStatus}.`
              );
              await clearCart();
            } else {
              setError(
                verifyData.error ??
                  "Payment signature verification failed on the server."
              );
            }
          },
        });
        rzp.open();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-ivory py-10">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-obsidian"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Boutique
            </Link>
            <h1 className="font-editorial mt-2 text-3xl font-semibold text-obsidian sm:text-4xl">
              Secure Checkout
            </h1>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-champagne/40 bg-white px-3.5 py-1.5 text-xs font-medium text-obsidian">
            <Lock className="h-3.5 w-3.5 text-champagne" />
            Razorpay Test Mode
          </div>
        </div>

        {!currentUser ? (
          <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-sm">
            <ShoppingBag className="mx-auto h-10 w-10 text-champagne" />
            <h2 className="font-editorial mt-3 text-2xl font-semibold text-obsidian">
              Sign in to complete your order
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-stone-600">
              Please sign in or create an account from the boutique header so your
              delivery address, order history, and tracking stay safely linked to
              your profile.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/login"
                className="inline-flex rounded-full bg-obsidian px-6 py-2.5 text-xs font-semibold text-white hover:bg-tealDeep"
              >
                Sign In
              </Link>
              <Link
                href="/register"
                className="inline-flex rounded-full border border-champagne bg-white px-6 py-2.5 text-xs font-semibold text-obsidian hover:bg-ivory"
              >
                Create Account
              </Link>
            </div>
          </div>
        ) : verifiedMessage ? (
          <div className="rounded-2xl border border-emerald-200 bg-white p-8 text-center shadow-sm">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
            <h2 className="font-editorial mt-3 text-3xl font-semibold text-obsidian">
              Order Confirmed
            </h2>
            <p className="mt-2 text-sm text-stone-600">{verifiedMessage}</p>
            <Link
              href="/"
              className="mt-6 inline-flex rounded-full bg-obsidian px-6 py-2.5 text-xs font-semibold text-white hover:bg-tealDeep"
            >
              Continue Shopping
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Left: Delivery Details */}
            <form
              onSubmit={handlePlaceOrder}
              className="space-y-6 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm lg:col-span-7"
            >
              <div className="flex items-center gap-2 border-b border-stone-100 pb-3">
                <MapPin className="h-4 w-4 text-champagne" />
                <h2 className="font-editorial text-xl font-semibold text-obsidian">
                  Delivery Address
                </h2>
              </div>

              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
                  {error}
                </div>
              )}

              {orderResult && !orderResult.razorpay.configured && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                  <p className="font-semibold">
                    Order {orderResult.order.orderNumber} created (Status:{" "}
                    {orderResult.order.status})
                  </p>
                  <p className="mt-1">
                    Razorpay Test Mode API keys are not yet configured in local{" "}
                    <code>.env</code>. Add <code>RAZORPAY_KEY_ID</code> (
                    <code>rzp_test_*</code>) and <code>RAZORPAY_KEY_SECRET</code>{" "}
                    to launch the live Razorpay Test Checkout modal.
                  </p>
                </div>
              )}

              {addresses.length > 0 && (
                <div className="space-y-2.5">
                  {addresses.map((addr) => (
                    <label
                      key={addr.id}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition ${
                        selectedAddressId === addr.id
                          ? "border-champagne bg-ivory/70"
                          : "border-stone-200 hover:border-stone-300"
                      }`}
                    >
                      <input
                        type="radio"
                        name="addressId"
                        checked={selectedAddressId === addr.id}
                        onChange={() => setSelectedAddressId(addr.id)}
                        className="mt-1"
                      />
                      <div className="text-xs">
                        <p className="font-semibold text-obsidian">
                          {addr.fullName}{" "}
                          {addr.label && (
                            <span className="ml-1 rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-medium text-stone-600">
                              {addr.label}
                            </span>
                          )}
                        </p>
                        <p className="mt-0.5 text-stone-600">
                          {addr.line1}
                          {addr.line2 ? `, ${addr.line2}` : ""},{" "}
                          {addr.city}, {addr.state} - {addr.pincode}
                        </p>
                        <p className="mt-0.5 text-stone-500">Phone: {addr.phone}</p>
                      </div>
                    </label>
                  ))}

                  <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-obsidian">
                    <input
                      type="radio"
                      name="addressId"
                      checked={selectedAddressId === "new"}
                      onChange={() => setSelectedAddressId("new")}
                    />
                    Deliver to a new address
                  </label>
                </div>
              )}

              {selectedAddressId === "new" && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-stone-700">
                      Full Name *
                    </label>
                    <input
                      required
                      type="text"
                      value={form.fullName}
                      onChange={(e) =>
                        setForm({ ...form, fullName: e.target.value })
                      }
                      className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs text-obsidian"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-stone-700">
                      Mobile Number (India) *
                    </label>
                    <input
                      required
                      type="tel"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="10-digit mobile number"
                      className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs text-obsidian"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold text-stone-700">
                      Address Line 1 *
                    </label>
                    <input
                      required
                      type="text"
                      value={form.addressLine1}
                      onChange={(e) =>
                        setForm({ ...form, addressLine1: e.target.value })
                      }
                      placeholder="House / Flat / Building / Street"
                      className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs text-obsidian"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold text-stone-700">
                      Address Line 2 (Optional)
                    </label>
                    <input
                      type="text"
                      value={form.addressLine2}
                      onChange={(e) =>
                        setForm({ ...form, addressLine2: e.target.value })
                      }
                      placeholder="Landmark / Area"
                      className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs text-obsidian"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-stone-700">
                      City *
                    </label>
                    <input
                      required
                      type="text"
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs text-obsidian"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-stone-700">
                      State *
                    </label>
                    <input
                      required
                      type="text"
                      value={form.state}
                      onChange={(e) => setForm({ ...form, state: e.target.value })}
                      className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs text-obsidian"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-stone-700">
                      PIN Code *
                    </label>
                    <input
                      required
                      type="text"
                      maxLength={6}
                      value={form.pincode}
                      onChange={(e) =>
                        setForm({ ...form, pincode: e.target.value })
                      }
                      placeholder="6-digit PIN"
                      className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs text-obsidian"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || cart.length === 0}
                className="w-full rounded-full bg-obsidian py-3.5 text-xs font-semibold uppercase tracking-widest text-white transition hover:bg-tealDeep disabled:opacity-50 cursor-pointer"
              >
                {submitting
                  ? "Creating Secure Order..."
                  : `Pay ₹${total.toLocaleString("en-IN")} (Razorpay Test Mode)`}
              </button>
            </form>

            {/* Right: Server-Calculated Order Summary */}
            <aside className="space-y-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm lg:col-span-5">
              <h2 className="font-editorial text-xl font-semibold text-obsidian">
                Order Summary
              </h2>

              {cart.length === 0 ? (
                <p className="text-xs text-stone-500">
                  Your shopping bag is currently empty.
                </p>
              ) : (
                <div className="divide-y divide-stone-100">
                  {cart.map((item) => (
                    <div
                      key={item.itemId}
                      className="flex items-center justify-between py-3 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-obsidian">{item.name}</p>
                        <p className="text-stone-500">
                          {item.finish} × {item.quantity}
                        </p>
                      </div>
                      <p className="font-semibold text-obsidian">
                        ₹{item.lineTotalINR.toLocaleString("en-IN")}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-2 border-t border-stone-200 pt-4 text-xs">
                <div className="flex justify-between text-stone-600">
                  <span>Subtotal</span>
                  <span>₹{subtotal.toLocaleString("en-IN")}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Coupon ({coupon?.code})</span>
                    <span>-₹{discount.toLocaleString("en-IN")}</span>
                  </div>
                )}
                {cartGiftWrap && (
                  <div className="flex justify-between text-stone-600">
                    <span className="inline-flex items-center gap-1">
                      <Gift className="h-3.5 w-3.5 text-champagne" />
                      Signature Gift Wrap
                    </span>
                    <span>₹49</span>
                  </div>
                )}
                <div className="flex justify-between text-stone-600">
                  <span>Shipping</span>
                  <span>{shipping === 0 ? "Free" : `₹${shipping}`}</span>
                </div>
                <div className="flex justify-between border-t border-stone-200 pt-3 text-sm font-semibold text-obsidian">
                  <span>Payable Total</span>
                  <span>₹{total.toLocaleString("en-IN")}</span>
                </div>
              </div>

              <div className="flex items-start gap-2 rounded-xl bg-ivory p-3 text-[11px] text-stone-600">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-champagne" />
                <span>
                  All prices, stock availability, and payment signatures are
                  verified server-side against Neon PostgreSQL.
                </span>
              </div>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
