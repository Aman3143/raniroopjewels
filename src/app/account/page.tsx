"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Gift,
  LogOut,
  MapPin,
  Package,
  Plus,
  Trash2,
  Truck,
  User,
  XCircle,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { Container } from "@/components/ui/Container";
import { addressSchema } from "@/lib/validation/auth";
import { updateProfileSchema } from "@/lib/validation/enquiries";

interface CustomerOrder {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  totalINR: number;
  createdAt: string;
  items: Array<{
    id: string;
    titleSnapshot?: string;
    variantSnapshot?: string;
    productNameSnapshot?: string;
    variantNameSnapshot?: string;
    quantity: number;
    lineTotalINR: number;
  }>;
  shipment: {
    courierName: string | null;
    trackingNumber: string | null;
    trackingUrl: string | null;
  } | null;
}

interface CustomerAddress {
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

interface CustomerHamperEnquiry {
  id: string;
  referenceCode: string;
  occasion: string;
  estimatedQuantity: number | null;
  budgetRange: string | null;
  status: string;
  createdAt: string;
}

interface CustomerContactEnquiry {
  id: string;
  subject: string;
  message: string;
  status: string;
  createdAt: string;
}

type AccountTab = "orders" | "enquiries" | "addresses" | "profile";

export default function CustomerAccountPage() {
  const { currentUser } = useStore();
  const [tab, setTab] = useState<AccountTab>("orders");
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [hampers, setHampers] = useState<CustomerHamperEnquiry[]>([]);
  const [contacts, setContacts] = useState<CustomerContactEnquiry[]>([]);
  const [profile, setProfile] = useState({ name: "", email: "", phone: "" });
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  // Add address form
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [addrForm, setAddrForm] = useState({
    label: "Home",
    fullName: "",
    phone: "",
    line1: "",
    line2: "",
    city: "",
    state: "",
    pincode: "",
    isDefault: true,
  });

  const loadAccountData = useCallback(async () => {
    if (!currentUser) return;
    setLoading(true);
    try {
      const [ordersRes, addrRes, enqRes, profRes] = await Promise.all([
        fetch("/api/orders"),
        fetch("/api/account/addresses"),
        fetch("/api/account/enquiries"),
        fetch("/api/account/profile"),
      ]);
      if (ordersRes.ok) {
        const d = await ordersRes.json();
        setOrders(d.orders ?? []);
      }
      if (addrRes.ok) {
        const d = await addrRes.json();
        setAddresses(d.addresses ?? []);
      }
      if (enqRes.ok) {
        const d = await enqRes.json();
        setHampers(d.hampers ?? []);
        setContacts(d.contacts ?? []);
      }
      if (profRes.ok) {
        const d = await profRes.json();
        setProfile({
          name: d.user?.name ?? "",
          email: d.user?.email ?? "",
          phone: d.user?.phone ?? "",
        });
      }
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    loadAccountData();
  }, [loadAccountData]);

  const handleCancelOrder = async (orderNumber: string) => {
    setNotice(null);
    const res = await fetch(`/api/orders/${orderNumber}/cancel`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: "Cancelled by customer from account" }),
    });
    const data = await res.json();
    if (!res.ok) {
      setNotice({ type: "err", text: data.error ?? "Unable to cancel order." });
      return;
    }
    setNotice({
      type: "ok",
      text: `Order ${orderNumber} cancellation processed (${data.order.status}).`,
    });
    await loadAccountData();
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);

    const parsed = addressSchema.safeParse({
      label: addrForm.label || undefined,
      fullName: addrForm.fullName,
      phone: addrForm.phone,
      line1: addrForm.line1,
      line2: addrForm.line2 || undefined,
      city: addrForm.city,
      state: addrForm.state,
      pincode: addrForm.pincode,
      isDefault: addrForm.isDefault,
    });
    if (!parsed.success) {
      setNotice({
        type: "err",
        text:
          parsed.error.issues[0]?.message ??
          "Please enter a valid Indian delivery address.",
      });
      return;
    }

    const res = await fetch("/api/account/addresses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsed.data),
    });
    const data = await res.json();
    if (!res.ok) {
      setNotice({ type: "err", text: data.error ?? "Could not save address." });
      return;
    }
    setNotice({ type: "ok", text: "Delivery address saved." });
    setShowAddAddress(false);
    setAddrForm({
      label: "Home",
      fullName: "",
      phone: "",
      line1: "",
      line2: "",
      city: "",
      state: "",
      pincode: "",
      isDefault: false,
    });
    await loadAccountData();
  };

  const handleDeleteAddress = async (id: string) => {
    setNotice(null);
    const res = await fetch(`/api/account/addresses/${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setNotice({ type: "ok", text: "Address removed." });
      await loadAccountData();
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);

    const parsed = updateProfileSchema.safeParse({
      name: profile.name,
      phone: profile.phone || null,
    });
    if (!parsed.success) {
      setNotice({
        type: "err",
        text: parsed.error.issues[0]?.message ?? "Please check your profile details.",
      });
      return;
    }

    const res = await fetch("/api/account/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsed.data),
    });
    const data = await res.json();
    if (!res.ok) {
      setNotice({ type: "err", text: data.error ?? "Profile update failed." });
      return;
    }
    setNotice({ type: "ok", text: "Profile updated successfully." });
    await loadAccountData();
  };

  return (
    <section className="min-h-[75vh] bg-ivory py-12">
      <Container>
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-champagne">
              Customer Account
            </p>
            <h1 className="font-editorial mt-1 text-3xl font-semibold text-obsidian sm:text-4xl">
              My Rani Roop Account
            </h1>
          </div>
          {currentUser && (
            <button
              type="button"
              onClick={async () => {
                await fetch("/api/auth/logout", { method: "POST" });
                window.location.href = "/login";
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-obsidian transition hover:border-obsidian hover:bg-stone-50 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          )}
        </div>

        {!currentUser ? (
          <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-sm">
            <User className="mx-auto h-10 w-10 text-champagne" />
            <h2 className="font-editorial mt-3 text-2xl font-semibold text-obsidian">
              Sign in to view your account
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-stone-600">
              Sign in from the boutique header to view your order history,
              shipment tracking, custom hamper enquiries, and saved Indian
              delivery addresses.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/login"
                className="rounded-full bg-obsidian px-6 py-2.5 text-xs font-semibold text-white hover:bg-tealDeep"
              >
                Sign In
              </Link>
              <Link
                href="/register"
                className="rounded-full border border-champagne bg-white px-6 py-2.5 text-xs font-semibold text-obsidian hover:bg-ivory"
              >
                Create Account
              </Link>
              <Link
                href="/track-order"
                className="rounded-full border border-stone-300 bg-white px-6 py-2.5 text-xs font-semibold text-obsidian hover:border-champagne"
              >
                Track an Order
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {notice && (
              <div
                className={`rounded-xl border px-4 py-3 text-xs ${
                  notice.type === "ok"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-rose-200 bg-rose-50 text-rose-800"
                }`}
              >
                {notice.text}
              </div>
            )}

            {/* Tabs */}
            <div className="flex flex-wrap gap-2 border-b border-stone-200 pb-3">
              {[
                { id: "orders", label: `My Orders (${orders.length})`, icon: Package },
                {
                  id: "enquiries",
                  label: `My Enquiries (${hampers.length + contacts.length})`,
                  icon: Gift,
                },
                {
                  id: "addresses",
                  label: `Addresses (${addresses.length})`,
                  icon: MapPin,
                },
                { id: "profile", label: "Profile", icon: User },
              ].map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id as AccountTab)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                    tab === id
                      ? "bg-obsidian text-white"
                      : "border border-stone-200 bg-white text-stone-700 hover:bg-stone-100"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              ))}
            </div>

            {loading ? (
              <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center text-xs text-stone-500">
                Loading your account...
              </div>
            ) : tab === "orders" ? (
              <div className="space-y-4">
                {orders.length === 0 ? (
                  <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center text-xs text-stone-500">
                    You have not placed any orders yet.{" "}
                    <Link href="/shop" className="font-semibold text-obsidian underline">
                      Explore the catalogue
                    </Link>
                  </div>
                ) : (
                  orders.map((order) => (
                    <div
                      key={order.id}
                      className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-100 pb-3">
                        <div>
                          <p className="text-sm font-semibold text-obsidian">
                            {order.orderNumber}
                          </p>
                          <p className="text-[11px] text-stone-500">
                            {new Date(order.createdAt).toLocaleString("en-IN")} ·
                            Total ₹{order.totalINR.toLocaleString("en-IN")}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 text-xs">
                          <span className="rounded-full bg-ivory px-3 py-1 font-semibold text-obsidian border border-stone-200">
                            {order.status}
                          </span>
                          {(order.status === "PENDING_PAYMENT" ||
                            order.status === "CONFIRMED") && (
                            <button
                              type="button"
                              onClick={() => handleCancelOrder(order.orderNumber)}
                              className="inline-flex items-center gap-1 rounded-full border border-rose-200 px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Cancel
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="mt-3 space-y-1.5 text-xs">
                        {order.items.map((item) => (
                          <div
                            key={item.id}
                            className="flex justify-between text-stone-700"
                          >
                            <span>
                              {item.titleSnapshot ?? item.productNameSnapshot ?? "Item"}{" "}
                              ({item.variantSnapshot ?? item.variantNameSnapshot ?? "Standard"}) ×{" "}
                              {item.quantity}
                            </span>
                            <span className="font-semibold text-obsidian">
                              ₹{item.lineTotalINR.toLocaleString("en-IN")}
                            </span>
                          </div>
                        ))}
                      </div>

                      {order.shipment && (
                        <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-ivory px-3.5 py-2.5 text-xs text-stone-700">
                          <Truck className="h-4 w-4 text-champagne" />
                          <span>
                            Courier:{" "}
                            <strong>{order.shipment.courierName ?? "Assigned"}</strong>
                          </span>
                          {order.shipment.trackingNumber && (
                            <span>
                              AWB: <strong>{order.shipment.trackingNumber}</strong>
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            ) : tab === "enquiries" ? (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="font-editorial text-xl font-semibold text-obsidian">
                      Custom Hamper Enquiries
                    </h2>
                    <Link
                      href="/custom-hampers"
                      className="text-xs font-semibold text-champagne underline"
                    >
                      New Enquiry
                    </Link>
                  </div>
                  {hampers.length === 0 ? (
                    <p className="text-xs text-stone-500">
                      No custom hamper enquiries linked to {currentUser.email}.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {hampers.map((h) => (
                        <div
                          key={h.id}
                          className="rounded-xl border border-stone-200 bg-ivory/60 p-3.5 text-xs"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-obsidian">
                              {h.referenceCode}
                            </span>
                            <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-obsidian border border-stone-200">
                              {h.status}
                            </span>
                          </div>
                          <p className="mt-1 text-stone-700">{h.occasion}</p>
                          <p className="mt-0.5 text-[11px] text-stone-500">
                            {new Date(h.createdAt).toLocaleDateString("en-IN")}
                            {h.estimatedQuantity
                              ? ` · Est. ${h.estimatedQuantity} boxes`
                              : ""}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="font-editorial text-xl font-semibold text-obsidian">
                      Support Messages
                    </h2>
                    <Link
                      href="/contact"
                      className="text-xs font-semibold text-champagne underline"
                    >
                      Contact Support
                    </Link>
                  </div>
                  {contacts.length === 0 ? (
                    <p className="text-xs text-stone-500">
                      No support messages linked to {currentUser.email}.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {contacts.map((c) => (
                        <div
                          key={c.id}
                          className="rounded-xl border border-stone-200 bg-ivory/60 p-3.5 text-xs"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-obsidian">
                              {c.subject}
                            </span>
                            <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-obsidian border border-stone-200">
                              {c.status}
                            </span>
                          </div>
                          <p className="mt-1 text-stone-600 line-clamp-2">
                            {c.message}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : tab === "addresses" ? (
              <div className="space-y-4">
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setShowAddAddress((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-obsidian px-4 py-2 text-xs font-semibold text-white hover:bg-tealDeep cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5 text-champagneLight" />
                    {showAddAddress ? "Cancel" : "Add Delivery Address"}
                  </button>
                </div>

                {showAddAddress && (
                  <form
                    onSubmit={handleAddAddress}
                    className="grid grid-cols-1 gap-4 rounded-2xl border border-stone-200 bg-white p-5 text-xs shadow-sm sm:grid-cols-2"
                  >
                    <input
                      required
                      placeholder="Full Name *"
                      value={addrForm.fullName}
                      onChange={(e) =>
                        setAddrForm({ ...addrForm, fullName: e.target.value })
                      }
                      className="rounded-lg border border-stone-300 px-3 py-2 text-obsidian"
                    />
                    <input
                      required
                      placeholder="10-digit Mobile *"
                      value={addrForm.phone}
                      onChange={(e) =>
                        setAddrForm({ ...addrForm, phone: e.target.value })
                      }
                      className="rounded-lg border border-stone-300 px-3 py-2 text-obsidian"
                    />
                    <input
                      required
                      placeholder="Address Line 1 *"
                      value={addrForm.line1}
                      onChange={(e) =>
                        setAddrForm({ ...addrForm, line1: e.target.value })
                      }
                      className="rounded-lg border border-stone-300 px-3 py-2 text-obsidian sm:col-span-2"
                    />
                    <input
                      required
                      placeholder="City *"
                      value={addrForm.city}
                      onChange={(e) =>
                        setAddrForm({ ...addrForm, city: e.target.value })
                      }
                      className="rounded-lg border border-stone-300 px-3 py-2 text-obsidian"
                    />
                    <input
                      required
                      placeholder="State *"
                      value={addrForm.state}
                      onChange={(e) =>
                        setAddrForm({ ...addrForm, state: e.target.value })
                      }
                      className="rounded-lg border border-stone-300 px-3 py-2 text-obsidian"
                    />
                    <input
                      required
                      maxLength={6}
                      placeholder="6-digit PIN Code *"
                      value={addrForm.pincode}
                      onChange={(e) =>
                        setAddrForm({ ...addrForm, pincode: e.target.value })
                      }
                      className="rounded-lg border border-stone-300 px-3 py-2 text-obsidian"
                    />
                    <button
                      type="submit"
                      className="rounded-full bg-obsidian px-5 py-2 font-semibold text-white hover:bg-tealDeep cursor-pointer"
                    >
                      Save Address
                    </button>
                  </form>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {addresses.map((a) => (
                    <div
                      key={a.id}
                      className="flex items-start justify-between rounded-2xl border border-stone-200 bg-white p-5 text-xs shadow-sm"
                    >
                      <div>
                        <p className="font-semibold text-obsidian">
                          {a.fullName}{" "}
                          {a.isDefault && (
                            <span className="ml-1 rounded-full bg-champagne/20 px-2 py-0.5 text-[10px] font-semibold text-obsidian">
                              Default
                            </span>
                          )}
                        </p>
                        <p className="mt-1 text-stone-600">
                          {a.line1}
                          {a.line2 ? `, ${a.line2}` : ""}, {a.city}, {a.state} -{" "}
                          {a.pincode}
                        </p>
                        <p className="mt-1 text-stone-500">Phone: {a.phone}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteAddress(a.id)}
                        className="rounded-full p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        aria-label="Delete address"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSaveProfile}
                className="max-w-lg space-y-4 rounded-2xl border border-stone-200 bg-white p-6 text-xs shadow-sm"
              >
                <div>
                  <label className="mb-1 block font-semibold text-stone-700">
                    Email Address
                  </label>
                  <input
                    disabled
                    value={profile.email}
                    className="w-full rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-stone-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-stone-700">
                    Full Name
                  </label>
                  <input
                    required
                    value={profile.name}
                    onChange={(e) =>
                      setProfile({ ...profile, name: e.target.value })
                    }
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-obsidian"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-stone-700">
                    Mobile Number (India)
                  </label>
                  <input
                    value={profile.phone}
                    onChange={(e) =>
                      setProfile({ ...profile, phone: e.target.value })
                    }
                    placeholder="10-digit mobile number"
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-obsidian"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-full bg-obsidian px-5 py-2.5 font-semibold text-white hover:bg-tealDeep cursor-pointer"
                >
                  Update Profile
                </button>
              </form>
            )}
          </div>
        )}
      </Container>
    </section>
  );
}
