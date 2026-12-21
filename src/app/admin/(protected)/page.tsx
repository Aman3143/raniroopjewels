import React from "react";
import Link from "next/link";
import { ProductStatus } from "@prisma/client";
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  FileEdit,
  Package,
  Plus,
} from "lucide-react";
import { prisma } from "@/lib/db";
import { isCloudStorageConfigured } from "@/lib/media/storage";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [
    totalProducts,
    activeProducts,
    draftProducts,
    archivedProducts,
    lowStockVariants,
    recentProducts,
  ] = await Promise.all([
    prisma.product.count(),
    prisma.product.count({ where: { status: ProductStatus.ACTIVE } }),
    prisma.product.count({ where: { status: ProductStatus.DRAFT } }),
    prisma.product.count({ where: { status: ProductStatus.ARCHIVED } }),
    prisma.productVariant.count({ where: { stockQty: { lte: 5 }, isActive: true } }),
    prisma.product.findMany({
      orderBy: { updatedAt: "desc" },
      take: 6,
      include: {
        category: { select: { name: true } },
        variants: { select: { stockQty: true, priceInPaise: true, isDefault: true } },
      },
    }),
  ]);

  const storageReady = isCloudStorageConfigured();

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-champagne">
            Overview
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-semibold text-obsidian sm:text-4xl">
            Store Management Dashboard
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

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-stone-400">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Total Products
            </span>
            <Package className="h-4 w-4 text-champagne" />
          </div>
          <p className="mt-2 font-editorial text-3xl font-semibold text-obsidian">
            {totalProducts}
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-stone-400">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Published
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-editorial text-3xl font-semibold text-emerald-700">
            {activeProducts}
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-stone-400">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Drafts
            </span>
            <FileEdit className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 font-editorial text-3xl font-semibold text-amber-700">
            {draftProducts}
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-stone-400">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Archived
            </span>
            <Archive className="h-4 w-4 text-stone-500" />
          </div>
          <p className="mt-2 font-editorial text-3xl font-semibold text-stone-600">
            {archivedProducts}
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-stone-400">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Low Stock SKUs
            </span>
            <AlertTriangle className="h-4 w-4 text-rose-500" />
          </div>
          <p className="mt-2 font-editorial text-3xl font-semibold text-rose-600">
            {lowStockVariants}
          </p>
        </div>
      </div>

      {/* Cloud Storage Status Banner */}
      <div
        className={`rounded-2xl border px-5 py-4 text-xs ${
          storageReady
            ? "border-emerald-200 bg-emerald-50 text-emerald-900"
            : "border-amber-200 bg-amber-50 text-amber-900"
        }`}
      >
        <p className="font-semibold">
          {storageReady
            ? "Persistent Cloud Image Storage (Cloudinary): Connected"
            : "Persistent Cloud Image Storage (Cloudinary): Not Yet Configured in .env"}
        </p>
        <p className="mt-1 opacity-85">
          {storageReady
            ? "New product image uploads are stored directly in Cloudinary CDN."
            : "Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET to .env to enable direct file uploads. You can still reference existing /images/ or HTTPS URLs immediately."}
        </p>
      </div>

      {/* Recent Products Table */}
      <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-stone-200 px-6 py-4">
          <h2 className="font-editorial text-2xl font-semibold text-obsidian">
            Recently Updated Products
          </h2>
          <Link
            href="/admin/products"
            className="text-xs font-semibold text-champagne hover:text-obsidian"
          >
            Manage All Products &rarr;
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-ivory text-[11px] uppercase tracking-wider text-stone-500">
              <tr>
                <th className="px-6 py-3">Product</th>
                <th className="px-6 py-3">Category</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Total Stock</th>
                <th className="px-6 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {recentProducts.map((p) => {
                const stock = p.variants.reduce((s, v) => s + v.stockQty, 0);
                return (
                  <tr key={p.id} className="hover:bg-ivory/50">
                    <td className="px-6 py-3.5 font-medium text-obsidian">
                      {p.title}
                    </td>
                    <td className="px-6 py-3.5 text-stone-600">
                      {p.category.name}
                    </td>
                    <td className="px-6 py-3.5">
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
                    <td className="px-6 py-3.5 font-semibold text-obsidian">
                      {stock}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <Link
                        href={`/admin/products/${p.id}/edit`}
                        className="font-semibold text-obsidian hover:text-champagne"
                      >
                        Edit
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
