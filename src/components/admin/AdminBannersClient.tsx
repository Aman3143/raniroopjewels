"use client";

import React, { useState, useCallback } from "react";
import Image from "next/image";
import {
  Eye,
  EyeOff,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Upload,
  X,
} from "lucide-react";

export interface SerializedBanner {
  id: string;
  placement: string;
  title: string;
  subtitle: string | null;
  badgeText: string | null;
  ctaText: string | null;
  ctaLink: string | null;
  desktopImageUrl: string;
  desktopStorageKey: string | null;
  mobileImageUrl: string | null;
  mobileStorageKey: string | null;
  altText: string | null;
  sortOrder: number;
  isActive: boolean;
}

const PLACEMENTS = [
  "all",
  "HERO",
  "FEATURED_EDIT",
  "GIFTING_SPOTLIGHT",
  "PROMO_STRIP",
  "CUSTOM_HAMPER",
] as const;

interface AdminBannersClientProps {
  initialBanners: SerializedBanner[];
  storageProvider: string;
}

export function AdminBannersClient({
  initialBanners,
  storageProvider,
}: AdminBannersClientProps) {
  const [banners, setBanners] = useState<SerializedBanner[]>(initialBanners);
  const [filter, setFilter] = useState<string>("all");
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  // Modal state for create / edit
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingSlot, setUploadingSlot] = useState<"desktop" | "mobile" | null>(
    null
  );

  const [form, setForm] = useState({
    placement: "HERO",
    title: "",
    subtitle: "",
    badgeText: "",
    ctaText: "",
    ctaLink: "/shop",
    desktopImageUrl: "/images/rr/img_8.jpg",
    desktopStorageKey: "",
    mobileImageUrl: "",
    mobileStorageKey: "",
    altText: "",
    sortOrder: 0,
    isActive: true,
  });

  const refreshBanners = useCallback(
    async (nextPlacement = filter) => {
      setLoading(true);
      try {
        const qs =
          nextPlacement && nextPlacement !== "all"
            ? `?placement=${encodeURIComponent(nextPlacement)}`
            : "";
        const res = await fetch(`/api/admin/banners${qs}`);
        if (res.ok) {
          const d = await res.json();
          setBanners(d.banners ?? []);
        }
      } finally {
        setLoading(false);
      }
    },
    [filter]
  );

  const openCreate = () => {
    setEditingId(null);
    setForm({
      placement: filter !== "all" ? filter : "HERO",
      title: "",
      subtitle: "",
      badgeText: "",
      ctaText: "Shop Now",
      ctaLink: "/shop",
      desktopImageUrl: "/images/rr/img_8.jpg",
      desktopStorageKey: "",
      mobileImageUrl: "",
      mobileStorageKey: "",
      altText: "",
      sortOrder: banners.length,
      isActive: true,
    });
    setModalOpen(true);
  };

  const openEdit = (b: SerializedBanner) => {
    setEditingId(b.id);
    setForm({
      placement: b.placement,
      title: b.title,
      subtitle: b.subtitle ?? "",
      badgeText: b.badgeText ?? "",
      ctaText: b.ctaText ?? "",
      ctaLink: b.ctaLink ?? "",
      desktopImageUrl: b.desktopImageUrl,
      desktopStorageKey: b.desktopStorageKey ?? "",
      mobileImageUrl: b.mobileImageUrl ?? "",
      mobileStorageKey: b.mobileStorageKey ?? "",
      altText: b.altText ?? "",
      sortOrder: b.sortOrder,
      isActive: b.isActive,
    });
    setModalOpen(true);
  };

  const handleUploadImage = async (
    slot: "desktop" | "mobile",
    file: File | null
  ) => {
    if (!file) return;
    setUploadingSlot(slot);
    setNotice(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "banners");
      const res = await fetch("/api/admin/media/upload", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice({ type: "err", text: data.error ?? "Upload failed." });
        return;
      }
      const img = data.images?.[0];
      if (img) {
        setForm((prev) =>
          slot === "desktop"
            ? {
                ...prev,
                desktopImageUrl: img.url,
                desktopStorageKey: img.storageKey ?? "",
              }
            : {
                ...prev,
                mobileImageUrl: img.url,
                mobileStorageKey: img.storageKey ?? "",
              }
        );
        setNotice({
          type: "ok",
          text: `${slot === "desktop" ? "Desktop" : "Mobile"} banner image uploaded.`,
        });
      }
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const payload = {
        placement: form.placement,
        title: form.title,
        subtitle: form.subtitle || null,
        badgeText: form.badgeText || null,
        ctaText: form.ctaText || null,
        ctaLink: form.ctaLink || null,
        desktopImageUrl: form.desktopImageUrl,
        desktopStorageKey: form.desktopStorageKey || null,
        mobileImageUrl: form.mobileImageUrl || null,
        mobileStorageKey: form.mobileStorageKey || null,
        altText: form.altText || null,
        sortOrder: Number(form.sortOrder) || 0,
        isActive: form.isActive,
      };

      const res = await fetch(
        editingId ? `/api/admin/banners/${editingId}` : "/api/admin/banners",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setNotice({ type: "err", text: data.error ?? "Could not save banner." });
        return;
      }
      setModalOpen(false);
      setNotice({
        type: "ok",
        text: editingId ? "Banner updated." : "Banner created.",
      });
      await refreshBanners();
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (b: SerializedBanner) => {
    const res = await fetch(`/api/admin/banners/${b.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !b.isActive }),
    });
    if (res.ok) {
      await refreshBanners();
    }
  };

  const handleDelete = async (b: SerializedBanner) => {
    if (!window.confirm(`Delete banner "${b.title}"?`)) return;
    const res = await fetch(`/api/admin/banners/${b.id}`, { method: "DELETE" });
    if (res.ok) {
      setNotice({ type: "ok", text: `Banner "${b.title}" deleted.` });
      await refreshBanners();
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-champagne">
            Website Merchandising
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-semibold text-obsidian sm:text-4xl">
            Homepage Banners &amp; Spotlights
          </h1>
          <p className="mt-1 text-xs text-stone-500">
            Active storage provider:{" "}
            <strong className="uppercase text-obsidian">{storageProvider}</strong>.
            Existing static storefront fallbacks remain active when a placement has
            no active database banners.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => refreshBanners()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-obsidian hover:border-champagne cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-full bg-obsidian px-4 py-2 text-xs font-semibold text-white hover:bg-tealDeep cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 text-champagneLight" />
            New Banner
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`flex items-center justify-between rounded-xl border px-4 py-3 text-xs ${
            notice.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Placement Filter Pills */}
      <div className="flex flex-wrap gap-1.5">
        {PLACEMENTS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => {
              setFilter(p);
              refreshBanners(p);
            }}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
              filter === p
                ? "bg-obsidian text-white"
                : "border border-stone-200 bg-white text-stone-700 hover:bg-stone-100"
            }`}
          >
            {p === "all" ? "All Placements" : p.replace(/_/g, " ")}
          </button>
        ))}
      </div>

      {/* Banners Grid */}
      {banners.length === 0 ? (
        <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center text-xs text-stone-500">
          No database banners created for this placement yet. The storefront is
          safely displaying its built-in luxury editorial fallbacks.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {banners.map((b) => (
            <div
              key={b.id}
              className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm"
            >
              <div className="relative aspect-[16/9] w-full bg-obsidian">
                <Image
                  src={b.desktopImageUrl}
                  alt={b.altText ?? b.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover"
                />
                <span className="absolute left-3 top-3 rounded-full bg-obsidian/80 px-2.5 py-0.5 text-[10px] font-semibold uppercase text-champagneLight">
                  {b.placement.replace(/_/g, " ")}
                </span>
                <span
                  className={`absolute right-3 top-3 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                    b.isActive
                      ? "bg-emerald-600 text-white"
                      : "bg-stone-700 text-stone-200"
                  }`}
                >
                  {b.isActive ? "ACTIVE" : "INACTIVE"}
                </span>
              </div>

              <div className="space-y-2 p-4 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-editorial text-lg font-semibold text-obsidian">
                    {b.title}
                  </h3>
                  <span className="rounded bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-600">
                    Order #{b.sortOrder}
                  </span>
                </div>
                {b.subtitle && (
                  <p className="line-clamp-2 text-stone-500">{b.subtitle}</p>
                )}

                <div className="flex items-center justify-between border-t border-stone-100 pt-3">
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(b)}
                      className="rounded-full border border-stone-300 px-3 py-1 font-semibold text-obsidian hover:border-champagne cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleActive(b)}
                      className="inline-flex items-center gap-1 rounded-full border border-stone-200 px-2.5 py-1 text-stone-600 hover:bg-stone-100 cursor-pointer"
                    >
                      {b.isActive ? (
                        <>
                          <EyeOff className="h-3 w-3" /> Hide
                        </>
                      ) : (
                        <>
                          <Eye className="h-3 w-3" /> Publish
                        </>
                      )}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(b)}
                    className="rounded-full p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    aria-label="Delete banner"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Banner Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/60 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <h2 className="font-editorial text-2xl font-semibold text-obsidian">
                {editingId ? "Edit Banner" : "Create Banner"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-full p-1 text-stone-500 hover:bg-stone-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-stone-700">
                    Placement *
                  </label>
                  <select
                    value={form.placement}
                    onChange={(e) =>
                      setForm({ ...form, placement: e.target.value })
                    }
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-obsidian"
                  >
                    {PLACEMENTS.filter((p) => p !== "all").map((p) => (
                      <option key={p} value={p}>
                        {p.replace(/_/g, " ")}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-stone-700">
                    Display Order
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.sortOrder}
                    onChange={(e) =>
                      setForm({ ...form, sortOrder: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-obsidian"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-stone-700">
                  Title *
                </label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-obsidian"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-stone-700">
                  Subtitle
                </label>
                <textarea
                  rows={2}
                  value={form.subtitle}
                  onChange={(e) =>
                    setForm({ ...form, subtitle: e.target.value })
                  }
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-obsidian"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  placeholder="Badge text (e.g. New Edit)"
                  value={form.badgeText}
                  onChange={(e) =>
                    setForm({ ...form, badgeText: e.target.value })
                  }
                  className="rounded-lg border border-stone-300 px-3 py-2 text-obsidian"
                />
                <input
                  placeholder="CTA text (e.g. Shop Now)"
                  value={form.ctaText}
                  onChange={(e) => setForm({ ...form, ctaText: e.target.value })}
                  className="rounded-lg border border-stone-300 px-3 py-2 text-obsidian"
                />
                <input
                  placeholder="CTA link (/shop or https://)"
                  value={form.ctaLink}
                  onChange={(e) => setForm({ ...form, ctaLink: e.target.value })}
                  className="rounded-lg border border-stone-300 px-3 py-2 text-obsidian"
                />
              </div>

              {/* Desktop Image */}
              <div className="rounded-xl border border-stone-200 bg-ivory/60 p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-obsidian">
                    Desktop Image URL *
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-obsidian px-3 py-1 text-[11px] font-semibold text-white">
                    <Upload className="h-3 w-3 text-champagneLight" />
                    {uploadingSlot === "desktop" ? "Uploading..." : "Upload File"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      className="hidden"
                      onChange={(e) =>
                        handleUploadImage("desktop", e.target.files?.[0] ?? null)
                      }
                    />
                  </label>
                </div>
                <input
                  required
                  value={form.desktopImageUrl}
                  onChange={(e) =>
                    setForm({ ...form, desktopImageUrl: e.target.value })
                  }
                  placeholder="/images/rr/img_8.jpg or https://..."
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-obsidian"
                />
              </div>

              {/* Optional Mobile Image */}
              <div className="rounded-xl border border-stone-200 bg-ivory/60 p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-obsidian">
                    Mobile Image URL (Optional)
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-stone-300 bg-white px-3 py-1 text-[11px] font-semibold text-obsidian">
                    <Upload className="h-3 w-3" />
                    {uploadingSlot === "mobile" ? "Uploading..." : "Upload Mobile"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      className="hidden"
                      onChange={(e) =>
                        handleUploadImage("mobile", e.target.files?.[0] ?? null)
                      }
                    />
                  </label>
                </div>
                <input
                  value={form.mobileImageUrl}
                  onChange={(e) =>
                    setForm({ ...form, mobileImageUrl: e.target.value })
                  }
                  placeholder="Optional mobile-cropped banner URL"
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-obsidian"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  placeholder="Accessible alt text"
                  value={form.altText}
                  onChange={(e) => setForm({ ...form, altText: e.target.value })}
                  className="rounded-lg border border-stone-300 px-3 py-2 text-obsidian"
                />
                <label className="flex items-center gap-2 font-semibold text-obsidian">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) =>
                      setForm({ ...form, isActive: e.target.checked })
                    }
                  />
                  Active (visible on live storefront)
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-full bg-obsidian px-5 py-2.5 font-semibold text-white hover:bg-tealDeep cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5 text-champagneLight" />
                  {saving ? "Saving..." : "Save Banner"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
