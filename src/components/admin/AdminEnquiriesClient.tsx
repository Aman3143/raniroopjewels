"use client";

import React, { useState, useCallback } from "react";
import { Gift, Mail, RefreshCw, Save, X } from "lucide-react";

export interface SerializedHamperEnquiry {
  id: string;
  referenceCode: string;
  customerName: string;
  email: string;
  phone: string;
  occasion: string;
  estimatedQuantity: number | null;
  targetDate: string | null;
  budgetRange: string | null;
  preferencesNotes: string | null;
  status: string;
  adminNotes: string | null;
  createdAt: string;
}

export interface SerializedContactEnquiry {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  status: string;
  createdAt: string;
}

interface AdminEnquiriesClientProps {
  initialHampers: SerializedHamperEnquiry[];
  initialContacts: SerializedContactEnquiry[];
}

const HAMPER_STATUSES = [
  "NEW",
  "CONTACTED",
  "QUOTED",
  "CONFIRMED",
  "CLOSED",
] as const;

function badgeClass(status: string): string {
  switch (status) {
    case "NEW":
      return "bg-sky-50 text-sky-700 border-sky-200";
    case "CONFIRMED":
    case "RESOLVED":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "CONTACTED":
    case "QUOTED":
      return "bg-amber-50 text-amber-700 border-amber-200";
    default:
      return "bg-stone-100 text-stone-600 border-stone-200";
  }
}

export function AdminEnquiriesClient({
  initialHampers,
  initialContacts,
}: AdminEnquiriesClientProps) {
  const [tab, setTab] = useState<"hampers" | "contacts">("hampers");
  const [hampers, setHampers] =
    useState<SerializedHamperEnquiry[]>(initialHampers);
  const [contacts, setContacts] =
    useState<SerializedContactEnquiry[]>(initialContacts);
  const [loading, setLoading] = useState(false);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  // Selected hamper for edit modal
  const [selectedHamper, setSelectedHamper] =
    useState<SerializedHamperEnquiry | null>(null);
  const [hamperStatus, setHamperStatus] = useState<string>("NEW");
  const [hamperNotes, setHamperNotes] = useState<string>("");
  const [saving, setSaving] = useState(false);

  const refreshAll = useCallback(async () => {
    setLoading(true);
    try {
      const [hRes, cRes] = await Promise.all([
        fetch("/api/admin/enquiries/hampers"),
        fetch("/api/admin/enquiries/contact"),
      ]);
      if (hRes.ok) {
        const d = await hRes.json();
        setHampers(d.enquiries ?? []);
      }
      if (cRes.ok) {
        const d = await cRes.json();
        setContacts(d.enquiries ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const handleSaveHamper = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedHamper) return;
    setSaving(true);
    setBanner(null);
    try {
      const res = await fetch(
        `/api/admin/enquiries/hampers/${selectedHamper.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: hamperStatus,
            adminNotes: hamperNotes.trim() || null,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: "err", text: data.error ?? "Update failed." });
        return;
      }
      setBanner({
        type: "ok",
        text: `Hamper lead ${selectedHamper.referenceCode} updated to ${hamperStatus}.`,
      });
      setSelectedHamper(null);
      await refreshAll();
    } finally {
      setSaving(false);
    }
  };

  const handleToggleContactStatus = async (c: SerializedContactEnquiry) => {
    const nextStatus = c.status === "RESOLVED" ? "NEW" : "RESOLVED";
    setBanner(null);
    const res = await fetch(`/api/admin/enquiries/contact/${c.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      setBanner({
        type: "ok",
        text: `Contact enquiry marked ${nextStatus}.`,
      });
      await refreshAll();
    } else {
      const data = await res.json();
      setBanner({ type: "err", text: data.error ?? "Update failed." });
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-champagne">
            Customer Leads &amp; Support
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-semibold text-obsidian sm:text-4xl">
            Enquiries Pipeline
          </h1>
        </div>
        <button
          type="button"
          onClick={refreshAll}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-obsidian hover:border-champagne cursor-pointer"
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
            className="text-xs font-semibold underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 border-b border-stone-200 pb-3">
        <button
          type="button"
          onClick={() => setTab("hampers")}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition cursor-pointer ${
            tab === "hampers"
              ? "bg-obsidian text-white"
              : "bg-white text-stone-700 border border-stone-200 hover:bg-stone-100"
          }`}
        >
          <Gift className="h-3.5 w-3.5" />
          Custom Hamper Leads ({hampers.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("contacts")}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition cursor-pointer ${
            tab === "contacts"
              ? "bg-obsidian text-white"
              : "bg-white text-stone-700 border border-stone-200 hover:bg-stone-100"
          }`}
        >
          <Mail className="h-3.5 w-3.5" />
          Contact Messages ({contacts.length})
        </button>
      </div>

      {tab === "hampers" ? (
        <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stone-200 bg-stone-50 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                <tr>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Occasion &amp; Qty</th>
                  <th className="px-4 py-3">Budget / Target</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {hampers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-stone-500">
                      No custom hamper enquiries yet.
                    </td>
                  </tr>
                ) : (
                  hampers.map((h) => (
                    <tr key={h.id} className="hover:bg-ivory/50">
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-obsidian">
                          {h.referenceCode}
                        </p>
                        <p className="text-[11px] text-stone-400">
                          {new Date(h.createdAt).toLocaleDateString("en-IN")}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-obsidian">
                          {h.customerName}
                        </p>
                        <p className="text-[11px] text-stone-500">
                          {h.email} · {h.phone}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-stone-700">
                        <p className="font-medium">{h.occasion}</p>
                        {h.estimatedQuantity && (
                          <p className="text-[11px] text-stone-500">
                            Est. {h.estimatedQuantity} hampers
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-stone-600">
                        <p>{h.budgetRange ?? "Not specified"}</p>
                        {h.targetDate && (
                          <p className="text-[11px] text-stone-400">
                            By {new Date(h.targetDate).toLocaleDateString("en-IN")}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badgeClass(
                            h.status
                          )}`}
                        >
                          {h.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedHamper(h);
                            setHamperStatus(h.status);
                            setHamperNotes(h.adminNotes ?? "");
                          }}
                          className="rounded-full border border-stone-300 px-3 py-1 text-xs font-semibold text-obsidian hover:border-champagne cursor-pointer"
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
      ) : (
        <div className="space-y-3">
          {contacts.length === 0 ? (
            <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center text-xs text-stone-500">
              No contact messages yet.
            </div>
          ) : (
            contacts.map((c) => (
              <div
                key={c.id}
                className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${badgeClass(
                          c.status
                        )}`}
                      >
                        {c.status}
                      </span>
                      <h3 className="text-sm font-semibold text-obsidian">
                        {c.subject}
                      </h3>
                    </div>
                    <p className="mt-1 text-xs text-stone-500">
                      {c.name} · {c.email}
                      {c.phone ? ` · ${c.phone}` : ""} ·{" "}
                      {new Date(c.createdAt).toLocaleString("en-IN")}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleContactStatus(c)}
                    className="rounded-full border border-stone-300 px-3 py-1.5 text-xs font-semibold text-obsidian hover:border-champagne cursor-pointer"
                  >
                    {c.status === "RESOLVED" ? "Reopen" : "Mark Resolved"}
                  </button>
                </div>
                <p className="mt-3 whitespace-pre-line rounded-xl bg-ivory p-3.5 text-xs leading-relaxed text-stone-700">
                  {c.message}
                </p>
              </div>
            ))
          )}
        </div>
      )}

      {/* Hamper Edit Modal */}
      {selectedHamper && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-stone-200 pb-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-widest text-champagne">
                  Custom Hamper Lead
                </p>
                <h3 className="font-editorial text-2xl font-semibold text-obsidian">
                  {selectedHamper.referenceCode}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedHamper(null)}
                className="rounded-full p-1 text-stone-500 hover:bg-stone-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {selectedHamper.preferencesNotes && (
              <div className="mt-4 rounded-xl bg-ivory p-3 text-xs text-stone-700">
                <p className="font-semibold text-obsidian">Customer Notes:</p>
                <p className="mt-1 whitespace-pre-line">
                  {selectedHamper.preferencesNotes}
                </p>
              </div>
            )}

            <form onSubmit={handleSaveHamper} className="mt-4 space-y-4 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-stone-700">
                  Pipeline Status
                </label>
                <select
                  value={hamperStatus}
                  onChange={(e) => setHamperStatus(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs text-obsidian"
                >
                  {HAMPER_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-stone-700">
                  Internal Admin Notes (never shown to customers)
                </label>
                <textarea
                  rows={3}
                  value={hamperNotes}
                  onChange={(e) => setHamperNotes(e.target.value)}
                  placeholder="Quote sent, preferred ribbon colour, follow-up date..."
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs text-obsidian"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-full bg-obsidian px-4 py-2 text-xs font-semibold text-white hover:bg-tealDeep cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5 text-champagneLight" />
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
