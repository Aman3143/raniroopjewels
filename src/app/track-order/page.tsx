"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ExternalLink,
  Package,
  Search,
  Truck,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";

interface TrackingResult {
  orderNumber: string;
  status: string;
  paymentStatus: string;
  totalINR: number;
  createdAt: string;
  updatedAt: string;
  itemCount: number;
  items: Array<{
    id: string;
    productNameSnapshot: string;
    variantNameSnapshot: string;
    quantity: number;
  }>;
  shipment: {
    courierName: string | null;
    trackingNumber: string | null;
    trackingUrl: string | null;
    shippedAt: string | null;
    deliveredAt: string | null;
  } | null;
}

const TIMELINE_STEPS = [
  "PENDING_PAYMENT",
  "CONFIRMED",
  "PACKED",
  "SHIPPED",
  "DELIVERED",
] as const;

export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState("");
  const [contact, setContact] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TrackingResult | null>(null);

  const handleLookup = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch("/api/orders/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber, contact }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Order not found.");
        return;
      }
      setResult(data.tracking);
    } finally {
      setLoading(false);
    }
  };

  const activeIdx = result
    ? TIMELINE_STEPS.indexOf(
        result.status as (typeof TIMELINE_STEPS)[number]
      )
    : -1;

  return (
    <section className="py-12 md:py-18">
      <Container>
        <div className="mx-auto max-w-2xl">
          <div className="text-center">
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-burnished">
              Order Assistance &middot; Rani Roop Ornaments
            </p>
            <h1 className="mt-3 font-serif text-4xl font-normal text-espresso sm:text-5xl">
              Track Your Order
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-taupe">
              Enter your order number along with the email address or 10-digit
              phone number used at checkout to check live fulfilment and courier
              tracking status.
            </p>
          </div>

          <form
            onSubmit={handleLookup}
            className="mt-8 space-y-4 border border-sand bg-porcelain p-6 shadow-[var(--shadow-card)] sm:p-8"
          >
            {error && (
              <div className="border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="track-order-num"
                  className="block text-[11px] font-medium uppercase tracking-[0.14em] text-espresso"
                >
                  Order Number *
                </label>
                <input
                  id="track-order-num"
                  required
                  type="text"
                  value={orderNumber}
                  onChange={(e) => setOrderNumber(e.target.value)}
                  placeholder="e.g. RRO-20261219-XXXX"
                  className="mt-2 w-full border border-sand bg-ivory px-3.5 py-2.5 text-sm text-espresso focus:border-burnished focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="track-contact"
                  className="block text-[11px] font-medium uppercase tracking-[0.14em] text-espresso"
                >
                  Checkout Email or Phone *
                </label>
                <input
                  id="track-contact"
                  required
                  type="text"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder="you@example.com or 9876543210"
                  className="mt-2 w-full border border-sand bg-ivory px-3.5 py-2.5 text-sm text-espresso focus:border-burnished focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <Button type="submit" variant="primary" disabled={loading}>
                <Search className="mr-2 h-3.5 w-3.5" />
                {loading ? "Checking Order..." : "Track Order"}
              </Button>
              <Link
                href="/account"
                className="text-xs text-taupe underline hover:text-espresso"
              >
                Signed in? View full history in My Account
              </Link>
            </div>
          </form>

          {result && (
            <div className="mt-8 space-y-6 border border-sand bg-porcelain p-6 shadow-[var(--shadow-card)] sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-sand pb-4">
                <div>
                  <p className="text-[11px] uppercase tracking-widest text-burnished">
                    Order Status
                  </p>
                  <h2 className="mt-1 font-serif text-2xl text-espresso">
                    {result.orderNumber}
                  </h2>
                  <p className="mt-1 text-xs text-taupe">
                    Placed on{" "}
                    {new Date(result.createdAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}{" "}
                    &middot; {result.itemCount} item(s) &middot; ₹
                    {result.totalINR.toLocaleString("en-IN")}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1.5 text-xs">
                  <span className="rounded-full border border-burnished/40 bg-ivory px-3 py-1 font-semibold text-espresso">
                    {result.status.replace(/_/g, " ")}
                  </span>
                  <span className="text-[11px] text-taupe">
                    Payment: {result.paymentStatus}
                  </span>
                </div>
              </div>

              {/* Status Timeline */}
              {activeIdx >= 0 ? (
                <div className="grid grid-cols-5 gap-2 text-center">
                  {TIMELINE_STEPS.map((step, idx) => {
                    const completed = idx <= activeIdx;
                    return (
                      <div key={step} className="flex flex-col items-center gap-1.5">
                        <CheckCircle2
                          className={`h-5 w-5 ${
                            completed ? "text-emerald-700" : "text-stone-300"
                          }`}
                        />
                        <span
                          className={`text-[10px] font-medium uppercase leading-tight ${
                            completed ? "text-espresso" : "text-stone-400"
                          }`}
                        >
                          {step.replace(/_/g, " ")}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                  Current order state: <strong>{result.status}</strong>. Please{" "}
                  <Link href="/contact" className="underline">
                    contact support
                  </Link>{" "}
                  if you need assistance.
                </div>
              )}

              {/* Shipment Tracking */}
              {result.shipment && (
                <div className="border border-sand bg-ivory p-4 text-xs">
                  <div className="flex items-center gap-2 font-semibold text-espresso">
                    <Truck className="h-4 w-4 text-burnished" />
                    Shipment Details
                  </div>
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 text-taupe">
                    <p>
                      Courier:{" "}
                      <strong className="text-espresso">
                        {result.shipment.courierName ?? "Assigned soon"}
                      </strong>
                    </p>
                    <p>
                      AWB / Tracking #:{" "}
                      <strong className="text-espresso">
                        {result.shipment.trackingNumber ?? "Pending dispatch"}
                      </strong>
                    </p>
                  </div>
                  {result.shipment.trackingUrl && (
                    <a
                      href={result.shipment.trackingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex items-center gap-1 font-semibold text-burnished underline"
                    >
                      Open Courier Tracking
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              )}

              {/* Items Summary */}
              <div>
                <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-taupe">
                  <Package className="h-3.5 w-3.5" />
                  Items in this Order
                </div>
                <div className="divide-y divide-sand border border-sand bg-ivory">
                  {result.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between px-4 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-medium text-espresso">
                          {item.productNameSnapshot}
                        </p>
                        <p className="text-taupe">{item.variantNameSnapshot}</p>
                      </div>
                      <span className="font-semibold text-espresso">
                        × {item.quantity}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </Container>
    </section>
  );
}
