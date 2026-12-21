"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  ImagePlus,
  Plus,
  Save,
  Star,
  Trash2,
  Upload,
} from "lucide-react";

export interface CategoryOption {
  id: string;
  name: string;
  slug: string;
}

export interface CollectionOption {
  id: string;
  name: string;
  slug: string;
}

export interface VariantDraft {
  id?: string;
  sku: string;
  name: string;
  priceINR: number;
  compareAtPriceINR: number | null;
  stockQty: number;
  lowStockThreshold: number;
  isDefault: boolean;
  isActive: boolean;
}

export interface ImageDraft {
  id?: string;
  url: string;
  storageKey?: string | null;
  altText: string;
  isPrimary: boolean;
  mimeType?: string | null;
  fileSizeBytes?: number | null;
  pendingFile?: File;
  previewUrl?: string;
}

export interface SpecRow {
  key: string;
  value: string;
}

export interface ProductFormInitialData {
  id: string;
  title: string;
  slug: string;
  shortDescription: string | null;
  description: string | null;
  categoryId: string;
  collectionIds: string[];
  status: "DRAFT" | "ACTIVE" | "ARCHIVED";
  isFeatured: boolean;
  isAntiTarnish: boolean;
  careInstructions: string | null;
  specifications: Record<string, unknown>;
  variants: VariantDraft[];
  images: ImageDraft[];
}

interface ProductFormProps {
  mode: "create" | "edit";
  categories: CategoryOption[];
  collections: CollectionOption[];
  cloudStorageConfigured: boolean;
  initialData?: ProductFormInitialData;
}

function slugify(val: string): string {
  return val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const DEFAULT_SPEC_ROWS: SpecRow[] = [
  { key: "material", value: "" },
  { key: "plating", value: "" },
  { key: "weight", value: "" },
  { key: "stoneType", value: "" },
  { key: "occasion", value: "" },
  { key: "badge", value: "New Drop" },
  { key: "shipsText", value: "Ships in 24 hrs" },
];

export function ProductForm({
  mode,
  categories,
  collections,
  cloudStorageConfigured,
  initialData,
}: ProductFormProps) {
  const router = useRouter();

  const [title, setTitle] = useState(initialData?.title ?? "");
  const [slug, setSlug] = useState(initialData?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(mode === "edit");
  const [shortDescription, setShortDescription] = useState(
    initialData?.shortDescription ?? ""
  );
  const [description, setDescription] = useState(initialData?.description ?? "");
  const [categoryId, setCategoryId] = useState(
    initialData?.categoryId ?? categories[0]?.id ?? ""
  );
  const [collectionIds, setCollectionIds] = useState<string[]>(
    initialData?.collectionIds ?? []
  );
  const [status, setStatus] = useState<"DRAFT" | "ACTIVE" | "ARCHIVED">(
    initialData?.status ?? "DRAFT"
  );
  const [isFeatured, setIsFeatured] = useState(initialData?.isFeatured ?? false);
  const [isAntiTarnish, setIsAntiTarnish] = useState(
    initialData?.isAntiTarnish ?? false
  );
  const [careInstructions, setCareInstructions] = useState(
    initialData?.careInstructions ?? ""
  );

  const [specRows, setSpecRows] = useState<SpecRow[]>(() => {
    if (initialData?.specifications && Object.keys(initialData.specifications).length > 0) {
      return Object.entries(initialData.specifications)
        .filter(([, v]) => typeof v === "string" || typeof v === "number")
        .map(([k, v]) => ({ key: k, value: String(v) }));
    }
    return DEFAULT_SPEC_ROWS;
  });

  const [variants, setVariants] = useState<VariantDraft[]>(
    initialData?.variants?.length
      ? initialData.variants
      : [
          {
            sku: "",
            name: "Gold",
            priceINR: 299,
            compareAtPriceINR: 599,
            stockQty: 10,
            lowStockThreshold: 5,
            isDefault: true,
            isActive: true,
          },
        ]
  );

  const [images, setImages] = useState<ImageDraft[]>(initialData?.images ?? []);
  const [manualImageUrl, setManualImageUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slugTouched) {
      setSlug(slugify(val));
    }
  };

  const toggleCollection = (id: string) => {
    setCollectionIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  // Variants helpers
  const addVariantRow = () => {
    setVariants((prev) => [
      ...prev,
      {
        sku: "",
        name: "Rose Gold",
        priceINR: prev[0]?.priceINR ?? 299,
        compareAtPriceINR: prev[0]?.compareAtPriceINR ?? null,
        stockQty: 10,
        lowStockThreshold: 5,
        isDefault: false,
        isActive: true,
      },
    ]);
  };

  const updateVariant = (idx: number, patch: Partial<VariantDraft>) => {
    setVariants((prev) =>
      prev.map((v, i) => {
        if (patch.isDefault === true) {
          return { ...v, isDefault: i === idx };
        }
        return i === idx ? { ...v, ...patch } : v;
      })
    );
  };

  const removeVariant = (idx: number) => {
    if (variants.length <= 1) return;
    setVariants((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      if (!next.some((v) => v.isDefault) && next.length > 0) {
        next[0] = { ...next[0], isDefault: true };
      }
      return next;
    });
  };

  // Image gallery helpers
  const handleSelectFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const newDrafts: ImageDraft[] = Array.from(fileList).map((file, idx) => ({
      url: "",
      previewUrl: URL.createObjectURL(file),
      pendingFile: file,
      altText: title || file.name.replace(/\.[^.]+$/, ""),
      isPrimary: images.length === 0 && idx === 0,
    }));

    setImages((prev) => [...prev, ...newDrafts]);
    e.target.value = "";
  };

  const handleAddImageUrl = () => {
    const trimmed = manualImageUrl.trim();
    if (!trimmed) return;
    setImages((prev) => [
      ...prev,
      {
        url: trimmed,
        altText: title || "Product image",
        isPrimary: prev.length === 0,
      },
    ]);
    setManualImageUrl("");
  };

  const setPrimaryImage = (idx: number) => {
    setImages((prev) => prev.map((img, i) => ({ ...img, isPrimary: i === idx })));
  };

  const moveImage = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= images.length) return;
    setImages((prev) => {
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const deleteImage = (idx: number) => {
    if (!window.confirm("Remove this image from the product gallery?")) return;
    setImages((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      if (!next.some((i) => i.isPrimary) && next.length > 0) {
        next[0] = { ...next[0], isPrimary: true };
      }
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    setSubmitting(true);

    try {
      // 1. Upload any locally selected pending files to persistent cloud storage first
      const resolvedImages: Array<{
        id?: string;
        url: string;
        storageKey?: string | null;
        altText?: string | null;
        sortOrder: number;
        isPrimary: boolean;
        mimeType?: string | null;
        fileSizeBytes?: number | null;
      }> = [];

      for (let i = 0; i < images.length; i++) {
        const img = images[i];
        if (img.pendingFile) {
          const fd = new FormData();
          fd.append("file", img.pendingFile);
          const upRes = await fetch("/api/admin/media/upload", {
            method: "POST",
            body: fd,
          });
          const upJson = await upRes.json();
          if (!upRes.ok) {
            throw new Error(
              upJson.error?.message || "Image upload failed. Check cloud storage configuration."
            );
          }
          const uploaded = upJson.images[0];
          resolvedImages.push({
            url: uploaded.url,
            storageKey: uploaded.storageKey,
            altText: img.altText || title,
            sortOrder: i,
            isPrimary: img.isPrimary,
            mimeType: uploaded.mimeType,
            fileSizeBytes: uploaded.fileSizeBytes,
          });
        } else {
          resolvedImages.push({
            ...(img.id ? { id: img.id } : {}),
            url: img.url,
            storageKey: img.storageKey ?? null,
            altText: img.altText || title,
            sortOrder: i,
            isPrimary: img.isPrimary,
            mimeType: img.mimeType ?? null,
            fileSizeBytes: img.fileSizeBytes ?? null,
          });
        }
      }

      // 2. Build clean JSONB specifications object
      const specifications: Record<string, string> = {};
      for (const row of specRows) {
        const k = row.key.trim();
        const v = row.value.trim();
        if (k && v) specifications[k] = v;
      }

      const payload = {
        title,
        slug,
        shortDescription: shortDescription.trim() || null,
        description: description.trim() || null,
        categoryId,
        collectionIds,
        status,
        isFeatured,
        isAntiTarnish,
        careInstructions: careInstructions.trim() || null,
        specifications,
        variants: variants.map((v) => ({
          ...(v.id ? { id: v.id } : {}),
          sku: v.sku.trim(),
          name: v.name.trim(),
          priceINR: Number(v.priceINR),
          compareAtPriceINR:
            v.compareAtPriceINR !== null && String(v.compareAtPriceINR) !== ""
              ? Number(v.compareAtPriceINR)
              : null,
          stockQty: Number(v.stockQty),
          lowStockThreshold: Number(v.lowStockThreshold || 5),
          isDefault: v.isDefault,
          isActive: v.isActive,
        })),
        images: resolvedImages,
      };

      const endpoint =
        mode === "create"
          ? "/api/admin/products"
          : `/api/admin/products/${initialData!.id}`;
      const method = mode === "create" ? "POST" : "PATCH";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to save product.");
      }

      setSuccessMsg(
        mode === "create"
          ? "Product created successfully!"
          : "Product updated successfully!"
      );
      router.push("/admin/products");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unexpected error occurred.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-xs font-medium text-rose-800"
        >
          {error}
        </div>
      )}
      {successMsg && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-xs font-medium text-emerald-800">
          {successMsg}
        </div>
      )}

      {/* Section 1: Basic Info & Publishing */}
      <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <h2 className="font-editorial text-2xl font-semibold text-obsidian">
          Product Details
        </h2>
        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-stone-700">
              Product Name *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="e.g. Royal Kundan Pearl Choker"
              className="w-full rounded-xl border border-stone-300 bg-ivory/50 px-3.5 py-2.5 text-sm focus:border-champagne focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-stone-700">
              URL Slug * (auto-generated, editable)
            </label>
            <input
              type="text"
              required
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(slugify(e.target.value));
              }}
              placeholder="royal-kundan-pearl-choker"
              className="w-full rounded-xl border border-stone-300 bg-ivory/50 px-3.5 py-2.5 font-mono text-xs focus:border-champagne focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-stone-700">
              Category *
            </label>
            <select
              required
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm focus:border-champagne focus:outline-none"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-stone-700">
              Publication Status
            </label>
            <select
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as "DRAFT" | "ACTIVE" | "ARCHIVED")
              }
              className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm focus:border-champagne focus:outline-none"
            >
              <option value="DRAFT">DRAFT (Hidden from storefront)</option>
              <option value="ACTIVE">ACTIVE (Live on storefront)</option>
              <option value="ARCHIVED">ARCHIVED (Hidden, orders preserved)</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="mb-1.5 block text-xs font-semibold text-stone-700">
              Short Description
            </label>
            <input
              type="text"
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              placeholder="Concise one-line boutique summary"
              className="w-full rounded-xl border border-stone-300 bg-ivory/50 px-3.5 py-2.5 text-sm focus:border-champagne focus:bg-white focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <label className="mb-1.5 block text-xs font-semibold text-stone-700">
              Full Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detailed story, styling notes, and package inclusions..."
              className="w-full rounded-xl border border-stone-300 bg-ivory/50 px-3.5 py-2.5 text-sm focus:border-champagne focus:bg-white focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <p className="mb-2 text-xs font-semibold text-stone-700">
              Collections
            </p>
            <div className="flex flex-wrap gap-2">
              {collections.map((col) => {
                const selected = collectionIds.includes(col.id);
                return (
                  <button
                    key={col.id}
                    type="button"
                    onClick={() => toggleCollection(col.id)}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                      selected
                        ? "border-obsidian bg-obsidian text-white"
                        : "border-stone-200 bg-ivory text-stone-700 hover:border-champagne"
                    }`}
                  >
                    {col.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 md:col-span-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-obsidian">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="accent-obsidian"
              />
              Featured Product
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-obsidian">
              <input
                type="checkbox"
                checked={isAntiTarnish}
                onChange={(e) => setIsAntiTarnish(e.target.checked)}
                className="accent-obsidian"
              />
              Anti-Tarnish Jewellery
            </label>
          </div>
        </div>
      </div>

      {/* Section 2: Variants, Pricing & Stock */}
      <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-obsidian">
              Variants, Pricing &amp; Inventory
            </h2>
            <p className="text-xs text-stone-500">
              Prices are saved in PostgreSQL as overflow-safe integer paise.
            </p>
          </div>
          <button
            type="button"
            onClick={addVariantRow}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 px-3.5 py-1.5 text-xs font-semibold text-obsidian hover:border-champagne cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Variant
          </button>
        </div>

        <div className="mt-5 space-y-4">
          {variants.map((v, idx) => (
            <div
              key={idx}
              className="grid grid-cols-2 gap-3 rounded-2xl border border-stone-200 bg-ivory/60 p-4 md:grid-cols-12"
            >
              <div className="col-span-2 md:col-span-3">
                <label className="mb-1 block text-[11px] font-semibold text-stone-600">
                  SKU *
                </label>
                <input
                  type="text"
                  required
                  value={v.sku}
                  onChange={(e) => updateVariant(idx, { sku: e.target.value })}
                  placeholder="RR-17-GOLD"
                  className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-2 font-mono text-xs"
                />
              </div>

              <div className="col-span-2 md:col-span-2">
                <label className="mb-1 block text-[11px] font-semibold text-stone-600">
                  Finish / Variant *
                </label>
                <input
                  type="text"
                  required
                  value={v.name}
                  onChange={(e) => updateVariant(idx, { name: e.target.value })}
                  placeholder="Gold"
                  className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-xs"
                />
              </div>

              <div className="md:col-span-2">
                <label className="mb-1 block text-[11px] font-semibold text-stone-600">
                  Selling Price (₹) *
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  step="1"
                  value={v.priceINR}
                  onChange={(e) =>
                    updateVariant(idx, { priceINR: Number(e.target.value) })
                  }
                  className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-xs"
                />
              </div>

              <div className="md:col-span-2">
                <label className="mb-1 block text-[11px] font-semibold text-stone-600">
                  Original MRP (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  step="1"
                  value={v.compareAtPriceINR ?? ""}
                  onChange={(e) =>
                    updateVariant(idx, {
                      compareAtPriceINR:
                        e.target.value === "" ? null : Number(e.target.value),
                    })
                  }
                  className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-xs"
                />
              </div>

              <div className="md:col-span-1">
                <label className="mb-1 block text-[11px] font-semibold text-stone-600">
                  Stock *
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  value={v.stockQty}
                  onChange={(e) =>
                    updateVariant(idx, { stockQty: Number(e.target.value) })
                  }
                  className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-xs"
                />
              </div>

              <div className="col-span-2 flex items-end justify-between gap-2 md:col-span-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 pb-2 text-[11px] font-semibold text-obsidian">
                  <input
                    type="radio"
                    name="defaultVariant"
                    checked={v.isDefault}
                    onChange={() => updateVariant(idx, { isDefault: true })}
                    className="accent-obsidian"
                  />
                  Default
                </label>
                {variants.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeVariant(idx)}
                    aria-label="Remove variant"
                    className="mb-1.5 rounded-lg p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Section 3: Product Image Gallery */}
      <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-obsidian">
              Product Image Gallery
            </h2>
            <p className="text-xs text-stone-500">
              Upload multiple images (JPEG, PNG, WebP, AVIF up to 5 MB), choose
              the primary thumbnail, reorder, and preview before saving.
            </p>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-obsidian px-4 py-2 text-xs font-semibold text-white transition hover:bg-tealDeep">
            <Upload className="h-3.5 w-3.5 text-champagneLight" />
            Upload Images
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={handleSelectFiles}
              className="hidden"
            />
          </label>
        </div>

        {!cloudStorageConfigured && (
          <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-[11px] text-amber-900">
            Note: Cloudinary env keys are not yet configured in `.env`. Direct
            file uploads will require `CLOUDINARY_*` keys; you can also link
            existing `/images/...` or HTTPS CDN URLs below right now.
          </p>
        )}

        {/* Optional Add-by-URL Input */}
        <div className="mt-4 flex gap-2">
          <input
            type="text"
            value={manualImageUrl}
            onChange={(e) => setManualImageUrl(e.target.value)}
            placeholder="Or paste an existing image path (/images/cat-rings.jpg) or HTTPS URL"
            className="flex-1 rounded-xl border border-stone-300 bg-ivory/50 px-3.5 py-2 text-xs focus:border-champagne focus:bg-white focus:outline-none"
          />
          <button
            type="button"
            onClick={handleAddImageUrl}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-semibold text-obsidian hover:border-champagne cursor-pointer"
          >
            <ImagePlus className="h-3.5 w-3.5" />
            Add URL
          </button>
        </div>

        {/* Gallery Preview Grid */}
        {images.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-dashed border-stone-300 bg-ivory/50 py-10 text-center text-xs text-stone-500">
            No images added yet. Upload files or add an image URL to preview.
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {images.map((img, idx) => {
              const displaySrc = img.previewUrl || img.url;
              return (
                <div
                  key={`${displaySrc}-${idx}`}
                  className={`flex flex-col overflow-hidden rounded-2xl border bg-ivory/40 ${
                    img.isPrimary
                      ? "border-champagne ring-2 ring-champagne/30"
                      : "border-stone-200"
                  }`}
                >
                  <div className="relative aspect-square bg-obsidian/5">
                    {img.previewUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={img.previewUrl}
                        alt={img.altText || "Preview"}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Image
                        src={img.url}
                        alt={img.altText || "Product image"}
                        fill
                        sizes="300px"
                        className="object-cover"
                      />
                    )}
                    {img.isPrimary && (
                      <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-obsidian px-2.5 py-0.5 text-[10px] font-bold uppercase text-champagneLight">
                        <Star className="h-3 w-3 fill-champagneLight" />
                        Primary
                      </span>
                    )}
                  </div>

                  <div className="space-y-2.5 p-3">
                    <input
                      type="text"
                      value={img.altText}
                      onChange={(e) =>
                        setImages((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, altText: e.target.value } : item
                          )
                        )
                      }
                      placeholder="Image alt text"
                      className="w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs"
                    />

                    <div className="flex items-center justify-between gap-1">
                      <button
                        type="button"
                        onClick={() => setPrimaryImage(idx)}
                        disabled={img.isPrimary}
                        className="rounded-lg border border-stone-200 bg-white px-2 py-1 text-[11px] font-semibold text-obsidian hover:border-champagne disabled:opacity-50 cursor-pointer"
                      >
                        {img.isPrimary ? "Primary" : "Set Primary"}
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveImage(idx, -1)}
                          disabled={idx === 0}
                          aria-label="Move image up"
                          className="rounded-lg border border-stone-200 bg-white p-1 text-stone-600 hover:text-obsidian disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveImage(idx, 1)}
                          disabled={idx === images.length - 1}
                          aria-label="Move image down"
                          className="rounded-lg border border-stone-200 bg-white p-1 text-stone-600 hover:text-obsidian disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteImage(idx)}
                          aria-label="Delete image"
                          className="rounded-lg border border-rose-200 bg-rose-50 p-1 text-rose-600 hover:bg-rose-100 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Section 4: Flexible Jewellery Specifications (JSONB) */}
      <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-obsidian">
              Jewellery Specifications (JSONB)
            </h2>
            <p className="text-xs text-stone-500">
              Flexible attributes stored in PostgreSQL JSONB (material, plating,
              weight, stone type, colour, size, occasion).
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setSpecRows((prev) => [...prev, { key: "", value: "" }])
            }
            className="inline-flex items-center gap-1 rounded-full border border-stone-300 px-3 py-1.5 text-xs font-semibold text-obsidian hover:border-champagne cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Spec
          </button>
        </div>

        <div className="mt-4 space-y-2.5">
          {specRows.map((row, idx) => (
            <div key={idx} className="grid grid-cols-12 gap-2">
              <input
                type="text"
                value={row.key}
                onChange={(e) =>
                  setSpecRows((prev) =>
                    prev.map((r, i) =>
                      i === idx ? { ...r, key: e.target.value } : r
                    )
                  )
                }
                placeholder="Attribute name (e.g. material)"
                className="col-span-5 rounded-lg border border-stone-300 bg-ivory/50 px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={row.value}
                onChange={(e) =>
                  setSpecRows((prev) =>
                    prev.map((r, i) =>
                      i === idx ? { ...r, value: e.target.value } : r
                    )
                  )
                }
                placeholder="Value (e.g. Brass, 18K Gold Plated)"
                className="col-span-6 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs"
              />
              <button
                type="button"
                onClick={() =>
                  setSpecRows((prev) => prev.filter((_, i) => i !== idx))
                }
                aria-label="Remove specification"
                className="col-span-1 flex items-center justify-center rounded-lg text-stone-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        <div className="mt-5">
          <label className="mb-1.5 block text-xs font-semibold text-stone-700">
            Care Instructions (Optional)
          </label>
          <input
            type="text"
            value={careInstructions}
            onChange={(e) => setCareInstructions(e.target.value)}
            placeholder="Store in a dry airtight pouch away from perfumes and moisture."
            className="w-full rounded-xl border border-stone-300 bg-ivory/50 px-3.5 py-2.5 text-xs focus:border-champagne focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Submit Bar */}
      <div className="flex flex-wrap items-center justify-end gap-3">
        <Link
          href="/admin/products"
          className="rounded-full border border-stone-300 px-5 py-2.5 text-xs font-semibold text-obsidian hover:bg-white"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 rounded-full bg-obsidian px-7 py-3 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-tealDeep disabled:opacity-60 cursor-pointer"
        >
          <Save className="h-4 w-4 text-champagneLight" />
          {submitting
            ? "Saving..."
            : mode === "create"
            ? "Create Product"
            : "Save Changes"}
        </button>
      </div>
    </form>
  );
}
