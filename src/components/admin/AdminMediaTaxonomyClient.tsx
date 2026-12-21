"use client";

import React, { useState, useCallback } from "react";
import Image from "next/image";
import {
  FolderTree,
  Image as ImageIcon,
  Layers,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Upload,
} from "lucide-react";

export interface SerializedMediaAsset {
  id: string;
  url: string;
  storageKey: string;
  provider: string;
  folder: string;
  mimeType: string;
  fileSizeBytes: number;
  altText: string | null;
  referenceCount: number;
  createdAt: string;
}

export interface SerializedAdminCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  imageStorageKey: string | null;
  imageAlt: string | null;
  sortOrder: number;
  isActive: boolean;
  _count: { products: number };
}

export interface SerializedAdminCollection {
  id: string;
  name: string;
  slug: string;
  type: string;
  description: string | null;
  bannerUrl: string | null;
  bannerStorageKey: string | null;
  bannerAlt: string | null;
  sortOrder: number;
  isActive: boolean;
  products: Array<{ id: string; title: string; slug: string }>;
  _count: { products: number };
}

interface AdminMediaTaxonomyClientProps {
  initialProvider: string;
  initialMigrationPending: boolean;
  initialAssets: SerializedMediaAsset[];
  initialCategories: SerializedAdminCategory[];
  initialCollections: SerializedAdminCollection[];
  allProducts: Array<{ id: string; title: string }>;
}

export function AdminMediaTaxonomyClient({
  initialProvider,
  initialMigrationPending,
  initialAssets,
  initialCategories,
  initialCollections,
  allProducts,
}: AdminMediaTaxonomyClientProps) {
  const [tab, setTab] = useState<"media" | "categories" | "collections">(
    "categories"
  );
  const [assets, setAssets] = useState<SerializedMediaAsset[]>(initialAssets);
  const [categories, setCategories] =
    useState<SerializedAdminCategory[]>(initialCategories);
  const [collections, setCollections] =
    useState<SerializedAdminCollection[]>(initialCollections);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  // Category Form
  const [catEditingId, setCatEditingId] = useState<string | null>(null);
  const [catForm, setCatForm] = useState({
    name: "",
    slug: "",
    description: "",
    imageUrl: "",
    imageAlt: "",
    sortOrder: 0,
    isActive: true,
  });

  // Collection Form
  const [colEditingId, setColEditingId] = useState<string | null>(null);
  const [colForm, setColForm] = useState({
    name: "",
    slug: "",
    type: "MERCHANDISING",
    description: "",
    bannerUrl: "",
    bannerAlt: "",
    sortOrder: 0,
    isActive: true,
    productIds: [] as string[],
  });

  const refreshAll = useCallback(async () => {
    setLoading(true);
    try {
      const [mRes, cRes, colRes] = await Promise.all([
        fetch("/api/admin/media"),
        fetch("/api/admin/categories"),
        fetch("/api/admin/collections"),
      ]);
      if (mRes.ok) {
        const d = await mRes.json();
        setAssets(d.assets ?? []);
      }
      if (cRes.ok) {
        const d = await cRes.json();
        setCategories(d.categories ?? []);
      }
      if (colRes.ok) {
        const d = await colRes.json();
        setCollections(d.collections ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const handleMultiUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setNotice(null);
    const fd = new FormData();
    fd.append("folder", "general");
    Array.from(files).forEach((f) => fd.append("files", f));
    const res = await fetch("/api/admin/media/upload", {
      method: "POST",
      body: fd,
    });
    const data = await res.json();
    if (!res.ok) {
      setNotice({ type: "err", text: data.error ?? "Upload failed." });
      return;
    }
    setNotice({
      type: "ok",
      text: `Uploaded ${data.images?.length ?? 0} image(s) cleanly.`,
    });
    await refreshAll();
  };

  const handleDeleteAsset = async (asset: SerializedMediaAsset) => {
    if (!window.confirm("Delete this media asset permanently?")) return;
    setNotice(null);
    const res = await fetch(`/api/admin/media/${asset.id}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!res.ok) {
      setNotice({ type: "err", text: data.error ?? "Cannot delete asset." });
      return;
    }
    setNotice({ type: "ok", text: "Media asset deleted safely." });
    await refreshAll();
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    const res = await fetch(
      catEditingId
        ? `/api/admin/categories/${catEditingId}`
        : "/api/admin/categories",
      {
        method: catEditingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: catForm.name,
          slug: catForm.slug,
          description: catForm.description || null,
          imageUrl: catForm.imageUrl || null,
          imageAlt: catForm.imageAlt || null,
          sortOrder: Number(catForm.sortOrder) || 0,
          isActive: catForm.isActive,
        }),
      }
    );
    const data = await res.json();
    if (!res.ok) {
      setNotice({ type: "err", text: data.error ?? "Category save failed." });
      return;
    }
    setNotice({
      type: "ok",
      text: catEditingId ? "Category updated." : "Category created.",
    });
    setCatEditingId(null);
    setCatForm({
      name: "",
      slug: "",
      description: "",
      imageUrl: "",
      imageAlt: "",
      sortOrder: 0,
      isActive: true,
    });
    await refreshAll();
  };

  const handleDeleteCategory = async (cat: SerializedAdminCategory) => {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    setNotice(null);
    const res = await fetch(`/api/admin/categories/${cat.id}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!res.ok) {
      setNotice({ type: "err", text: data.error ?? "Delete blocked." });
      return;
    }
    setNotice({ type: "ok", text: `Category "${cat.name}" deleted.` });
    await refreshAll();
  };

  const handleSaveCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    const res = await fetch(
      colEditingId
        ? `/api/admin/collections/${colEditingId}`
        : "/api/admin/collections",
      {
        method: colEditingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: colForm.name,
          slug: colForm.slug,
          type: colForm.type,
          description: colForm.description || null,
          bannerUrl: colForm.bannerUrl || null,
          bannerAlt: colForm.bannerAlt || null,
          sortOrder: Number(colForm.sortOrder) || 0,
          isActive: colForm.isActive,
          productIds: colForm.productIds,
        }),
      }
    );
    const data = await res.json();
    if (!res.ok) {
      setNotice({ type: "err", text: data.error ?? "Collection save failed." });
      return;
    }
    setNotice({
      type: "ok",
      text: colEditingId ? "Collection updated." : "Collection created.",
    });
    setColEditingId(null);
    setColForm({
      name: "",
      slug: "",
      type: "MERCHANDISING",
      description: "",
      bannerUrl: "",
      bannerAlt: "",
      sortOrder: 0,
      isActive: true,
      productIds: [],
    });
    await refreshAll();
  };

  const handleDeleteCollection = async (col: SerializedAdminCollection) => {
    if (!window.confirm(`Delete collection "${col.name}"? Products will be preserved.`))
      return;
    setNotice(null);
    const res = await fetch(`/api/admin/collections/${col.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setNotice({ type: "ok", text: `Collection "${col.name}" deleted safely.` });
      await refreshAll();
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-champagne">
            Media &amp; Taxonomy Management
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-semibold text-obsidian sm:text-4xl">
            Media Library, Categories &amp; Collections
          </h1>
          <p className="mt-1 text-xs text-stone-500">
            Storage provider:{" "}
            <strong className="uppercase text-obsidian">{initialProvider}</strong>
            {initialProvider === "none" &&
              " — Configure Amazon S3 (AWS_REGION, AWS_S3_BUCKET) or Cloudinary in .env to enable cloud file uploads."}
          </p>
        </div>
        <button
          type="button"
          onClick={refreshAll}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-obsidian hover:border-champagne cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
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

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-stone-200 pb-3">
        <button
          type="button"
          onClick={() => setTab("categories")}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold cursor-pointer ${
            tab === "categories"
              ? "bg-obsidian text-white"
              : "border border-stone-200 bg-white text-stone-700"
          }`}
        >
          <FolderTree className="h-3.5 w-3.5" />
          Categories ({categories.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("collections")}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold cursor-pointer ${
            tab === "collections"
              ? "bg-obsidian text-white"
              : "border border-stone-200 bg-white text-stone-700"
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          Collections ({collections.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("media")}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold cursor-pointer ${
            tab === "media"
              ? "bg-obsidian text-white"
              : "border border-stone-200 bg-white text-stone-700"
          }`}
        >
          <ImageIcon className="h-3.5 w-3.5" />
          Media Library ({assets.length})
        </button>
      </div>

      {/* TAB 1: CATEGORIES */}
      {tab === "categories" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSaveCategory}
            className="space-y-3 rounded-2xl border border-stone-200 bg-white p-5 text-xs shadow-sm lg:col-span-5"
          >
            <h2 className="font-editorial text-xl font-semibold text-obsidian">
              {catEditingId ? "Edit Category" : "Create Category"}
            </h2>
            <input
              required
              placeholder="Category Name *"
              value={catForm.name}
              onChange={(e) => {
                const name = e.target.value;
                setCatForm((prev) => ({
                  ...prev,
                  name,
                  slug: catEditingId
                    ? prev.slug
                    : name
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, "-")
                        .replace(/^-|-$/g, ""),
                }));
              }}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-obsidian"
            />
            <input
              required
              placeholder="Slug (e.g. necklaces-chains) *"
              value={catForm.slug}
              onChange={(e) => setCatForm({ ...catForm, slug: e.target.value })}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-obsidian"
            />
            <input
              placeholder="Image URL (/images/... or https://...)"
              value={catForm.imageUrl}
              onChange={(e) =>
                setCatForm({ ...catForm, imageUrl: e.target.value })
              }
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-obsidian"
            />
            <input
              placeholder="Image Alt Text"
              value={catForm.imageAlt}
              onChange={(e) =>
                setCatForm({ ...catForm, imageAlt: e.target.value })
              }
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-obsidian"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                min={0}
                placeholder="Display Order"
                value={catForm.sortOrder}
                onChange={(e) =>
                  setCatForm({ ...catForm, sortOrder: Number(e.target.value) })
                }
                className="rounded-lg border border-stone-300 px-3 py-2 text-obsidian"
              />
              <label className="flex items-center gap-2 font-semibold text-obsidian">
                <input
                  type="checkbox"
                  checked={catForm.isActive}
                  onChange={(e) =>
                    setCatForm({ ...catForm, isActive: e.target.checked })
                  }
                />
                Active
              </label>
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-full bg-obsidian px-4 py-2 font-semibold text-white hover:bg-tealDeep cursor-pointer"
              >
                <Save className="h-3.5 w-3.5 text-champagneLight" />
                {catEditingId ? "Update Category" : "Create Category"}
              </button>
              {catEditingId && (
                <button
                  type="button"
                  onClick={() => setCatEditingId(null)}
                  className="rounded-full border border-stone-300 px-4 py-2 font-semibold text-stone-600 cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="space-y-2.5 lg:col-span-7">
            {categories.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between rounded-2xl border border-stone-200 bg-white p-4 text-xs shadow-sm"
              >
                <div className="flex items-center gap-3">
                  {c.imageUrl && (
                    <div className="relative h-12 w-12 overflow-hidden rounded-lg bg-obsidian">
                      <Image
                        src={c.imageUrl}
                        alt={c.imageAlt ?? c.name}
                        fill
                        sizes="48px"
                        className="object-cover"
                      />
                    </div>
                  )}
                  <div>
                    <p className="font-semibold text-obsidian">
                      {c.name}{" "}
                      <span className="text-[11px] font-normal text-stone-400">
                        /{c.slug}
                      </span>
                    </p>
                    <p className="text-[11px] text-stone-500">
                      Order #{c.sortOrder} · {c._count.products} product(s) ·{" "}
                      {c.isActive ? "Active" : "Disabled"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setCatEditingId(c.id);
                      setCatForm({
                        name: c.name,
                        slug: c.slug,
                        description: c.description ?? "",
                        imageUrl: c.imageUrl ?? "",
                        imageAlt: c.imageAlt ?? "",
                        sortOrder: c.sortOrder,
                        isActive: c.isActive,
                      });
                    }}
                    className="rounded-full border border-stone-300 px-3 py-1 font-semibold text-obsidian cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteCategory(c)}
                    className="rounded-full p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    aria-label="Delete category"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: COLLECTIONS */}
      {tab === "collections" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSaveCollection}
            className="space-y-3 rounded-2xl border border-stone-200 bg-white p-5 text-xs shadow-sm lg:col-span-5"
          >
            <h2 className="font-editorial text-xl font-semibold text-obsidian">
              {colEditingId ? "Edit Collection" : "Create Collection"}
            </h2>
            <input
              required
              placeholder="Collection Name *"
              value={colForm.name}
              onChange={(e) => {
                const name = e.target.value;
                setColForm((prev) => ({
                  ...prev,
                  name,
                  slug: colEditingId
                    ? prev.slug
                    : name
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, "-")
                        .replace(/^-|-$/g, ""),
                }));
              }}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-obsidian"
            />
            <input
              required
              placeholder="Slug *"
              value={colForm.slug}
              onChange={(e) => setColForm({ ...colForm, slug: e.target.value })}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-obsidian"
            />
            <input
              placeholder="Cover Banner URL (/images/... or https://...)"
              value={colForm.bannerUrl}
              onChange={(e) =>
                setColForm({ ...colForm, bannerUrl: e.target.value })
              }
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-obsidian"
            />
            <textarea
              rows={2}
              placeholder="Collection description"
              value={colForm.description}
              onChange={(e) =>
                setColForm({ ...colForm, description: e.target.value })
              }
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-obsidian"
            />
            <div className="max-h-36 overflow-y-auto rounded-lg border border-stone-200 p-2.5 space-y-1">
              <p className="font-semibold text-stone-600">
                Assign Products ({colForm.productIds.length} selected)
              </p>
              {allProducts.map((p) => (
                <label key={p.id} className="flex items-center gap-2 text-stone-700">
                  <input
                    type="checkbox"
                    checked={colForm.productIds.includes(p.id)}
                    onChange={(e) => {
                      setColForm((prev) => ({
                        ...prev,
                        productIds: e.target.checked
                          ? [...prev.productIds, p.id]
                          : prev.productIds.filter((id) => id !== p.id),
                      }));
                    }}
                  />
                  {p.title}
                </label>
              ))}
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-full bg-obsidian px-4 py-2 font-semibold text-white hover:bg-tealDeep cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5 text-champagneLight" />
                {colEditingId ? "Update Collection" : "Create Collection"}
              </button>
              {colEditingId && (
                <button
                  type="button"
                  onClick={() => setColEditingId(null)}
                  className="rounded-full border border-stone-300 px-4 py-2 font-semibold text-stone-600 cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="space-y-2.5 lg:col-span-7">
            {collections.map((col) => (
              <div
                key={col.id}
                className="flex items-center justify-between rounded-2xl border border-stone-200 bg-white p-4 text-xs shadow-sm"
              >
                <div>
                  <p className="font-semibold text-obsidian">
                    {col.name}{" "}
                    <span className="text-[11px] font-normal text-stone-400">
                      /{col.slug}
                    </span>
                  </p>
                  <p className="text-[11px] text-stone-500">
                    {col._count.products} product(s) · Order #{col.sortOrder} ·{" "}
                    {col.isActive ? "Active" : "Disabled"}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setColEditingId(col.id);
                      setColForm({
                        name: col.name,
                        slug: col.slug,
                        type: col.type,
                        description: col.description ?? "",
                        bannerUrl: col.bannerUrl ?? "",
                        bannerAlt: col.bannerAlt ?? "",
                        sortOrder: col.sortOrder,
                        isActive: col.isActive,
                        productIds: col.products.map((p) => p.id),
                      });
                    }}
                    className="rounded-full border border-stone-300 px-3 py-1 font-semibold text-obsidian cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteCollection(col)}
                    className="rounded-full p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    aria-label="Delete collection"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: MEDIA LIBRARY */}
      {tab === "media" && (
        <div className="space-y-4">
          {initialMigrationPending && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
              The additive Phase 6 migration (`MediaAsset` table) is staged and
              awaiting your approval before deployment. Once applied, uploaded
              cloud assets will appear here with live reference counts.
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
            <div className="text-xs">
              <p className="font-semibold text-obsidian">
                Upload Website &amp; Product Images
              </p>
              <p className="text-stone-500">
                Supports JPEG, PNG, WebP, and AVIF up to 5 MB each. Magic-byte
                content verified server-side.
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-obsidian px-4 py-2 text-xs font-semibold text-white hover:bg-tealDeep">
              <Upload className="h-3.5 w-3.5 text-champagneLight" />
              Upload Images
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/avif"
                className="hidden"
                onChange={(e) => handleMultiUpload(e.target.files)}
              />
            </label>
          </div>

          {assets.length === 0 ? (
            <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center text-xs text-stone-500">
              No cloud media assets registered yet.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {assets.map((a) => (
                <div
                  key={a.id}
                  className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm"
                >
                  <div className="relative aspect-square bg-obsidian">
                    <Image
                      src={a.url}
                      alt={a.altText ?? a.storageKey}
                      fill
                      sizes="20vw"
                      className="object-cover"
                    />
                  </div>
                  <div className="p-3 text-[11px]">
                    <p className="truncate font-semibold text-obsidian">
                      {a.folder} · {(a.fileSizeBytes / 1024).toFixed(0)} KB
                    </p>
                    <p className="text-stone-500">
                      Refs: {a.referenceCount} · {a.provider.toUpperCase()}
                    </p>
                    <button
                      type="button"
                      disabled={a.referenceCount > 0}
                      onClick={() => handleDeleteAsset(a)}
                      className="mt-2 inline-flex items-center gap-1 text-rose-600 disabled:text-stone-300 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                      {a.referenceCount > 0 ? "In Use" : "Delete"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
