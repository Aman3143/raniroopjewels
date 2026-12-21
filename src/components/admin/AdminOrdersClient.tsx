"use client";

import React, { useState, useCallback } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  PackageCheck,
  RefreshCw,
  RotateCcw,
  Search,
  Truck,
  X,
} from "lucide-react";

export interface SerializedAdminOrder {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  customerEmail: string;
  customerPhone: string;
  totalINR: number;
  subtotalINR: number;
  shippingINR: number;
  discountINR: number;
  giftNote: string | null;
  adminNotes: string | null;
  shippingAddressSnapshot: Record<string, string>;
  createdAt: string;
  items: Array<{
    id: string;
    titleSnapshot?: string;
    variantSnapshot?: string;
    productNameSnapshot?: string;
    variantNameSnapshot?: string;
    skuSnapshot: string;
    quantity: number;
    unitPriceINR: number;
    lineTotalINR: number;
  }>;
  payments: Array<{
    id: string;
    provider: string;
    providerOrderId: string | null;
    providerPaymentId: string | null;
    status: string;
    amountINR: number;
  }>;
  refunds: Array<{
    id: string;
    providerRefundId: string | null;
    status: string;
    amountINR: number;
    reason: string;
  }>;
  shipment: {
    courierName: string | null;
    trackingNumber: string | null;
    trackingUrl: string | null;
  } | null;
}

export interface SerializedOutboxEvent {
  id: string;
  eventType: string;
  aggregateType: string;
  aggregateId: string;
  status: string;
  attempts: number;
  maxAttempts: number;
  lastError: string | null;
  createdAt: string;
}

interface AdminOrdersClientProps {
  initialOrders: SerializedAdminOrder[];
  initialOutbox: SerializedOutboxEvent[];
}

const ORDER_STATUSES = [
  "all",
  "PENDING_PAYMENT",
  "CONFIRMED",
  "PACKED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "REFUND_REQUIRED",
] as const;

function statusBadgeClass(status: string): string {
  switch (status) {
    case "CONFIRMED":
    case "DELIVERED":
    case "PAID":
    case "PROCESSED":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "REFUND_REQUIRED":
    case "FAILED":
      return "bg-rose-50 text-rose-700 border-rose-200";
    case "SHIPPED":
    case "PACKED":
    case "PROCESSING":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "REFUNDED":
    case "CANCELLED":
      return "bg-stone-100 text-stone-600 border-stone-200";
    default:
      return "bg-sky-50 text-sky-700 border-sky-200";
  }
}

export function AdminOrdersClient({
  initialOrders,
  initialOutbox,
}: AdminOrdersClientProps) {
  const [orders, setOrders] = useState<SerializedAdminOrder[]>(initialOrders);
  const [outbox, setOutbox] = useState<SerializedOutboxEvent[]>(initialOutbox);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [processingOutbox, setProcessingOutbox] = useState(false);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  // Selected order for detail / status / refund modal
  const [selected, setSelected] = useState<SerializedAdminOrder | null>(null);
  const [editStatus, setEditStatus] = useState<string>("");
  const [editNotes, setEditNotes] = useState<string>("");
  const [courierName, setCourierName] = useState<string>("");
  const [trackingNumber, setTrackingNumber] = useState<string>("");
  const [refundReason, setRefundReason] = useState<string>("");
  const [saving, setSaving] = useState(false);

  const refreshAll = useCallback(
    async (nextStatus = statusFilter, nextSearch = search) => {
      setLoading(true);
      try {
        const qs = new URLSearchParams();
        if (nextStatus && nextStatus !== "all") qs.set("status", nextStatus);
        if (nextSearch.trim()) qs.set("q", nextSearch.trim());

        const [ordersRes, outboxRes] = await Promise.all([
          fetch(`/api/admin/orders?${qs.toString()}`),
          fetch("/api/admin/outbox?limit=25"),
        ]);
        if (ordersRes.ok) {
          const data = await ordersRes.json();
          setOrders(data.orders ?? []);
        }
        if (outboxRes.ok) {
          const data = await outboxRes.json();
          setOutbox(data.events ?? []);
        }
      } finally {
        setLoading(false);
      }
    },
    [statusFilter, search]
  );

  const openOrderModal = (order: SerializedAdminOrder) => {
    setSelected(order);
    setEditStatus(order.status);
    setEditNotes(order.adminNotes ?? "");
    setCourierName(order.shipment?.courierName ?? "");
    setTrackingNumber(order.shipment?.trackingNumber ?? "");
    setRefundReason("");
  };

  const handleSaveOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    setBanner(null);
    try {
      const res = await fetch(`/api/admin/orders/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: editStatus,
          adminNotes: editNotes.trim() || null,
          courierName: courierName.trim() || null,
          trackingNumber: trackingNumber.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: "err", text: data.error ?? "Failed to update order." });
        return;
      }
      setBanner({
        type: "ok",
        text: `Order ${selected.orderNumber} updated to ${editStatus}.`,
      });
      setSelected(null);
      await refreshAll();
    } finally {
      setSaving(false);
    }
  };

  const handleInitiateRefund = async () => {
    if (!selected || refundReason.trim().length < 3) {
      setBanner({
        type: "err",
        text: "Please enter a refund reason (at least 3 characters).",
      });
      return;
    }
    setSaving(true);
    setBanner(null);
    try {
      const res = await fetch(`/api/admin/orders/${selected.id}/refund`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: refundReason.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: "err", text: data.error ?? "Refund initiation failed." });
        return;
      }
      setBanner({
        type: "ok",
        text: data.duplicate
          ? `Refund already exists for ${selected.orderNumber} (${data.refund.status}).`
          : `Test-mode refund initiated for ${selected.orderNumber} (${data.refund.status}).`,
      });
      setSelected(null);
      await refreshAll();
    } finally {
      setSaving(false);
    }
  };

  const handleProcessOutbox = async () => {
    setProcessingOutbox(true);
    setBanner(null);
    try {
      const res = await fetch("/api/admin/outbox/process", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: "err", text: data.error ?? "Outbox dispatch failed." });
        return;
      }
      setBanner({
        type: "ok",
        text: `Outbox processed: ${data.summary.processedCount} dispatched, ${data.summary.failedCount} failed (scanned ${data.summary.scanned}).`,
      });
      await refreshAll();
    } finally {
      setProcessingOutbox(false);
    }
  };

  const refundRequiredCount = orders.filter(
    (o) => o.status === "REFUND_REQUIRED"
  ).length;
  const shortageAlerts = outbox.filter(
    (e) =>
      e.eventType === "INVENTORY_SHORTAGE" || e.eventType === "REFUND_REQUIRED"
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-champagne">
            Operations &amp; Payments (Test Mode)
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-semibold text-obsidian sm:text-4xl">
            Orders, Refunds &amp; Outbox Alerts
          </h1>
        </div>
        <button
          type="button"
          onClick={() => refreshAll()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-obsidian transition hover:border-champagne cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {banner && (
        <div
          className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
            banner.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          <span>{banner.text}</span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="ml-3 text-xs font-semibold underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Alert Banner for REFUND_REQUIRED / Shortage */}
      {(refundRequiredCount > 0 || shortageAlerts.length > 0) && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50/80 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              <div>
                <h2 className="text-sm font-semibold text-rose-900">
                  Attention Required: {refundRequiredCount} Refund-Required Order(s) &amp;{" "}
                  {shortageAlerts.length} Shortage/Refund Outbox Alert(s)
                </h2>
                <p className="mt-0.5 text-xs text-rose-700">
                  Orders flagged REFUND_REQUIRED had payment captured while stock was
                  insufficient. Review and initiate test-mode refunds below.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleProcessOutbox}
              disabled={processingOutbox}
              className="rounded-full bg-rose-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-800 cursor-pointer"
            >
              {processingOutbox ? "Processing..." : "Process Pending Outbox"}
            </button>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap gap-1.5">
          {ORDER_STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setStatusFilter(st);
                refreshAll(st, search);
              }}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                statusFilter === st
                  ? "bg-obsidian text-white"
                  : "bg-stone-100 text-stone-700 hover:bg-stone-200"
              }`}
            >
              {st === "all" ? "All Orders" : st.replace(/_/g, " ")}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            refreshAll(statusFilter, search);
          }}
          className="flex items-center gap-2"
        >
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Order #, email or phone..."
              className="rounded-full border border-stone-300 py-1.5 pl-8 pr-3 text-xs text-obsidian focus:border-champagne focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-full bg-champagne px-3.5 py-1.5 text-xs font-semibold text-obsidian cursor-pointer"
          >
            Filter
          </button>
        </form>
      </div>

      {/* Orders Table */}
      <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-stone-200 bg-stone-50 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Items</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Order Status</th>
                <th className="px-4 py-3">Payment / Refunds</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-stone-500">
                    No orders match the current filter.
                  </td>
                </tr>
              ) : (
                orders.map((order) => (
                  <tr key={order.id} className="hover:bg-ivory/50">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-obsidian">
                        {order.orderNumber}
                      </p>
                      <p className="text-[11px] text-stone-400">
                        {new Date(order.createdAt).toLocaleString("en-IN")}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-obsidian">
                        {order.shippingAddressSnapshot?.fullName ?? "Customer"}
                      </p>
                      <p className="text-[11px] text-stone-500">
                        {order.customerEmail} · {order.customerPhone}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-stone-700">
                      {order.items.reduce((sum, i) => sum + i.quantity, 0)} item(s)
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-obsidian">
                      ₹{order.totalINR.toLocaleString("en-IN")}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusBadgeClass(
                          order.status
                        )}`}
                      >
                        {order.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-col gap-1">
                        <span
                          className={`inline-flex w-fit rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusBadgeClass(
                            order.paymentStatus
                          )}`}
                        >
                          {order.paymentStatus}
                        </span>
                        {order.refunds.length > 0 && (
                          <span className="text-[10px] text-stone-500">
                            Refund: {order.refunds[0].status} (₹
                            {order.refunds[0].amountINR.toLocaleString("en-IN")})
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => openOrderModal(order)}
                        className="rounded-full border border-stone-300 px-3 py-1 text-xs font-semibold text-obsidian transition hover:border-champagne hover:bg-ivory cursor-pointer"
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Durable Outbox Panel */}
      <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-editorial text-xl font-semibold text-obsidian">
              Durable Transactional Outbox
            </h2>
            <p className="text-xs text-stone-500">
              Crash-safe payment, inventory shortage, and refund-required events stored
              in PostgreSQL.
            </p>
          </div>
          <button
            type="button"
            onClick={handleProcessOutbox}
            disabled={processingOutbox}
            className="inline-flex items-center gap-1.5 rounded-full bg-obsidian px-4 py-2 text-xs font-semibold text-white transition hover:bg-tealDeep cursor-pointer"
          >
            <CheckCircle2 className="h-3.5 w-3.5 text-champagneLight" />
            {processingOutbox ? "Dispatching..." : "Run Outbox Worker"}
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-stone-200 text-[11px] uppercase text-stone-500">
              <tr>
                <th className="py-2 pr-3">Event Type</th>
                <th className="py-2 pr-3">Aggregate</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Attempts</th>
                <th className="py-2">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {outbox.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-stone-400">
                    No outbox events recorded yet.
                  </td>
                </tr>
              ) : (
                outbox.map((ev) => (
                  <tr key={ev.id}>
                    <td className="py-2.5 pr-3 font-semibold text-obsidian">
                      {ev.eventType}
                    </td>
                    <td className="py-2.5 pr-3 text-stone-600">
                      {ev.aggregateType}: {ev.aggregateId.slice(0, 12)}…
                    </td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusBadgeClass(
                          ev.status
                        )}`}
                      >
                        {ev.status}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 text-stone-600">
                      {ev.attempts} / {ev.maxAttempts}
                    </td>
                    <td className="py-2.5 text-stone-500">
                      {new Date(ev.createdAt).toLocaleString("en-IN")}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Detail & Management Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/60 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-stone-200 pb-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-widest text-champagne">
                  Order Management
                </p>
                <h3 className="font-editorial text-2xl font-semibold text-obsidian">
                  {selected.orderNumber}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-full p-1.5 text-stone-500 hover:bg-stone-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-5 text-xs">
              {/* Shipping Address */}
              {selected.shippingAddressSnapshot && (
                <div className="rounded-xl border border-stone-200 bg-ivory/60 px-3.5 py-2.5 text-stone-700">
                  <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                    Delivery Address
                  </p>
                  <p className="font-semibold text-obsidian">
                    {selected.shippingAddressSnapshot.fullName ?? "Customer"} ·{" "}
                    {selected.shippingAddressSnapshot.phone ?? selected.customerPhone}
                  </p>
                  <p className="text-stone-600">
                    {[
                      selected.shippingAddressSnapshot.line1,
                      selected.shippingAddressSnapshot.line2,
                      selected.shippingAddressSnapshot.city,
                      selected.shippingAddressSnapshot.state,
                      selected.shippingAddressSnapshot.pincode,
                      selected.shippingAddressSnapshot.country,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                </div>
              )}

              {/* Items */}
              <div>
                <p className="mb-2 font-semibold uppercase tracking-wider text-stone-500">
                  Items ({selected.items.length})
                </p>
                <div className="divide-y divide-stone-100 rounded-xl border border-stone-200">
                  {selected.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between px-3 py-2.5"
                    >
                      <div>
                        <p className="font-semibold text-obsidian">
                          {item.titleSnapshot ?? item.productNameSnapshot ?? "Item"}
                        </p>
                        <p className="text-stone-500">
                          {item.variantSnapshot ?? item.variantNameSnapshot ?? "Standard"} · SKU{" "}
                          {item.skuSnapshot} × {item.quantity}
                        </p>
                      </div>
                      <p className="font-semibold text-obsidian">
                        ₹{item.lineTotalINR.toLocaleString("en-IN")}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Status & Shipment Form */}
              <form onSubmit={handleSaveOrder} className="space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-semibold text-stone-700">
                      Order Status
                    </label>
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value)}
                      className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs text-obsidian"
                    >
                      {ORDER_STATUSES.filter((s) => s !== "all").map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-stone-700">
                      Courier Partner
                    </label>
                    <input
                      type="text"
                      value={courierName}
                      onChange={(e) => setCourierName(e.target.value)}
                      placeholder="e.g. Delhivery / BlueDart"
                      className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs text-obsidian"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-stone-700">
                    Tracking Number (AWB)
                  </label>
                  <input
                    type="text"
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    placeholder="AWB tracking ID"
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs text-obsidian"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-stone-700">
                    Admin Notes
                  </label>
                  <textarea
                    rows={2}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs text-obsidian"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 rounded-full bg-obsidian px-4 py-2 text-xs font-semibold text-white hover:bg-tealDeep cursor-pointer"
                  >
                    <PackageCheck className="h-3.5 w-3.5 text-champagneLight" />
                    {saving ? "Saving..." : "Update Order & Tracking"}
                  </button>
                </div>
              </form>

              {/* Test-Mode Refund Panel */}
              {selected.paymentStatus === "PAID" && (
                <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4">
                  <div className="flex items-center gap-2 font-semibold text-rose-900">
                    <RotateCcw className="h-4 w-4" />
                    Initiate Razorpay Test-Mode Refund
                  </div>
                  <p className="mt-1 text-[11px] text-rose-700">
                    Idempotent refund workflow. Live refunds are blocked unless
                    explicitly enabled.
                  </p>
                  <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={refundReason}
                      onChange={(e) => setRefundReason(e.target.value)}
                      placeholder="Reason (e.g. Inventory shortage / Customer request)"
                      className="flex-1 rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs text-obsidian"
                    />
                    <button
                      type="button"
                      onClick={handleInitiateRefund}
                      disabled={saving}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800 cursor-pointer"
                    >
                      <Truck className="h-3.5 w-3.5" />
                      Issue Test Refund
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
