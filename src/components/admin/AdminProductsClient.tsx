"use client";

import React, { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Archive,
  CheckCircle2,
  Edit3,
  Plus,
  RefreshCw,
  Search,
} from "lucide-react";

interface CategoryOption {
  id: string;
  name: string;
}

interface AdminProductRow {
  id: string;
  title: string;
  slug: string;
  status: "DRAFT" | "ACTIVE" | "ARCHIVED";
  category: { id: string; name: string };
  totalStock: number;
  lowStock: boolean;
  defaultPriceINR: number;
  variants: Array<{
    id: string;
    sku: string;
    name: string;
    stockQty: number;
    priceINR: number;
  }>;
  images: Array<{ url: string; isPrimary: boolean }>;
}

export function AdminProductsClient({
  categories,
}: {
  categories: CategoryOption[];
}) {
  const [products, setProducts] = useState<AdminProductRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [categoryId, setCategoryId] = useState("all");
  const [status, setStatus] = useState("all");
  const [stock, setStock] = useState("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [feedback, setFeedback] = useState("");

  // Quick Stock Adjustment Modal State
  const [stockTarget, setStockTarget] = useState<{
    productId: string;
    productTitle: string;
    variantId: string;
    sku: string;
    currentStock: number;
  } | null>(null);
  const [stockDelta, setStockDelta] = useState(5);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (categoryId !== "all") params.set("categoryId", categoryId);
      if (status !== "all") params.set("status", status);
      if (stock !== "all") params.set("stock", stock);
      params.set("page", String(page));
      params.set("limit", "15");

      const res = await fetch(`/api/admin/products?${params.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const json = await res.json();
      setProducts(json.products ?? []);
      setTotal(json.pagination?.total ?? 0);
      setTotalPages(json.pagination?.totalPages ?? 1);
    } finally {
      setLoading(false);
    }
  }, [q, categoryId, status, stock, page]);

  useEffect(() => {
    const t = window.setTimeout(fetchProducts, 150);
    return () => window.clearTimeout(t);
  }, [fetchProducts]);

  const handleStatusChange = async (
    productId: string,
    nextStatus: "DRAFT" | "ACTIVE" | "ARCHIVED"
  ) => {
    const res = await fetch(`/api/admin/products/${productId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      setFeedback(`Updated product status to ${nextStatus}.`);
      fetchProducts();
    }
  };

  const handleAdjustStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stockTarget || stockDelta === 0) return;

    const res = await fetch(
      `/api/admin/products/${stockTarget.productId}/stock`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          variantId: stockTarget.variantId,
          changeQty: Number(stockDelta),
          referenceId: "ADMIN_QUICK_ADJUST",
        }),
      }
    );
    const json = await res.json();
    if (!res.ok) {
      setFeedback(json.error?.message || "Stock adjustment failed.");
      return;
    }
    setFeedback(
      `Adjusted stock for ${stockTarget.sku} → new balance: ${json.variant.stockQty}.`
    );
    setStockTarget(null);
    fetchProducts();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-champagne">
            Catalogue Management
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-semibold text-obsidian sm:text-4xl">
            Products ({total})
          </h1>
        </div>

        <Link
          href="/admin/products/new"
          className="inline-flex items-center gap-2 rounded-full bg-obsidian px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-tealDeep"
        >
          <Plus className="h-4 w-4 text-champagneLight" />
          Add New Product
        </Link>
      </div>

      {feedback && (
        <div className="rounded-xl border border-champagne/50 bg-white px-4 py-3 text-xs font-medium text-obsidian shadow-sm">
          {feedback}
        </div>
      )}

      {/* Filters Bar */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Search by product name, slug, or SKU..."
            className="w-full rounded-xl border border-stone-200 bg-ivory/60 py-2 pr-3 pl-9 text-xs focus:border-champagne focus:bg-white focus:outline-none"
          />
        </div>

        <select
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs"
        >
          <option value="all">All Statuses</option>
          <option value="ACTIVE">Published (ACTIVE)</option>
          <option value="DRAFT">Draft</option>
          <option value="ARCHIVED">Archived</option>
        </select>

        <select
          value={stock}
          onChange={(e) => {
            setStock(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs"
        >
          <option value="all">All Stock Levels</option>
          <option value="in_stock">In Stock</option>
          <option value="low_stock">Low Stock (≤ 5)</option>
          <option value="out_of_stock">Out of Stock (0)</option>
        </select>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-ivory text-[11px] uppercase tracking-wider text-stone-500">
              <tr>
                <th className="px-5 py-3">Product</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-stone-500">
                    Loading products from Neon PostgreSQL...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-stone-500">
                    No matching products found.
                  </td>
                </tr>
              ) : (
                products.map((p) => {
                  const thumb =
                    p.images.find((i) => i.isPrimary)?.url ??
                    p.images[0]?.url ??
                    "/images/rr/img_0.jpg";
                  const primaryVar = p.variants[0];

                  return (
                    <tr key={p.id} className="hover:bg-ivory/50">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-stone-200 bg-ivory">
                            <Image
                              src={thumb}
                              alt={p.title}
                              fill
                              sizes="44px"
                              className="object-cover"
                            />
                          </div>
                          <div>
                            <p className="font-semibold text-obsidian">
                              {p.title}
                            </p>
                            <p className="font-mono text-[10px] text-stone-400">
                              {primaryVar?.sku ?? p.slug} ({p.variants.length}{" "}
                              {p.variants.length === 1 ? "variant" : "variants"})
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-stone-600">
                        {p.category.name}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-obsidian">
                        ₹{p.defaultPriceINR.toLocaleString("en-IN")}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-semibold ${
                              p.totalStock === 0
                                ? "text-rose-600"
                                : p.lowStock
                                ? "text-amber-600"
                                : "text-obsidian"
                            }`}
                          >
                            {p.totalStock}
                          </span>
                          {primaryVar && (
                            <button
                              type="button"
                              onClick={() => {
                                setStockDelta(5);
                                setStockTarget({
                                  productId: p.id,
                                  productTitle: p.title,
                                  variantId: primaryVar.id,
                                  sku: primaryVar.sku,
                                  currentStock: primaryVar.stockQty,
                                });
                              }}
                              title="Adjust stock"
                              className="rounded-md border border-stone-200 px-1.5 py-0.5 text-[10px] font-medium text-stone-600 hover:border-champagne hover:text-obsidian cursor-pointer"
                            >
                              <RefreshCw className="inline h-2.5 w-2.5" /> Adjust
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                            p.status === "ACTIVE"
                              ? "bg-emerald-50 text-emerald-700"
                              : p.status === "DRAFT"
                              ? "bg-amber-50 text-amber-700"
                              : "bg-stone-100 text-stone-600"
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            href={`/admin/products/${p.id}/edit`}
                            className="inline-flex items-center gap-1 rounded-full border border-stone-200 px-2.5 py-1 text-[11px] font-semibold text-obsidian hover:border-champagne"
                          >
                            <Edit3 className="h-3 w-3" />
                            Edit
                          </Link>
                          {p.status !== "ACTIVE" ? (
                            <button
                              type="button"
                              onClick={() => handleStatusChange(p.id, "ACTIVE")}
                              className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              Publish
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                handleStatusChange(p.id, "ARCHIVED")
                              }
                              className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2.5 py-1 text-[11px] font-semibold text-stone-600 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                            >
                              <Archive className="h-3 w-3" />
                              Archive
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-stone-200 px-5 py-3 text-xs">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-full border border-stone-200 px-3 py-1 font-semibold disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>
            <span className="text-stone-500">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-full border border-stone-200 px-3 py-1 font-semibold disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* Quick Stock Adjustment Modal */}
      {stockTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/55 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="font-editorial text-2xl font-semibold text-obsidian">
              Adjust Inventory
            </h3>
            <p className="mt-1 text-xs text-stone-500">
              {stockTarget.productTitle} ({stockTarget.sku}) · Current Stock:{" "}
              <strong>{stockTarget.currentStock}</strong>
            </p>
            <form onSubmit={handleAdjustStock} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-700">
                  Change Quantity (+ to add, - to deduct)
                </label>
                <input
                  type="number"
                  required
                  value={stockDelta}
                  onChange={(e) => setStockDelta(Number(e.target.value))}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
                <p className="mt-1 text-[11px] text-stone-500">
                  New balance:{" "}
                  <strong>{stockTarget.currentStock + stockDelta}</strong>{" "}
                  (recorded in InventoryLog)
                </p>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setStockTarget(null)}
                  className="rounded-full border border-stone-300 px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-obsidian px-5 py-2 text-xs font-semibold text-white hover:bg-tealDeep cursor-pointer"
                >
                  Save Adjustment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
