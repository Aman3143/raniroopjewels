import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getAdminProductById } from "@/lib/admin/products-service";
import { isCloudStorageConfigured } from "@/lib/media/storage";
import { ProductForm } from "@/components/admin/ProductForm";

export const dynamic = "force-dynamic";

interface EditPageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminEditProductPage({ params }: EditPageProps) {
  const { id } = await params;

  let data;
  try {
    data = await getAdminProductById(id);
  } catch {
    notFound();
  }

  const [categories, collections] = await Promise.all([
    prisma.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true, slug: true },
    }),
    prisma.collection.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true },
    }),
  ]);

  const { product, inventoryLogs } = data;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-champagne">
            Edit Product
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-semibold text-obsidian sm:text-4xl">
            {product.title}
          </h1>
        </div>
        <Link
          href="/admin/products"
          className="text-xs font-semibold text-stone-600 hover:text-obsidian"
        >
          &larr; Back to Products
        </Link>
      </div>

      <ProductForm
        mode="edit"
        categories={categories}
        collections={collections}
        cloudStorageConfigured={isCloudStorageConfigured()}
        initialData={{
          id: product.id,
          title: product.title,
          slug: product.slug,
          shortDescription: product.shortDescription,
          description: product.description,
          categoryId: product.categoryId,
          collectionIds: product.collections.map((c) => c.id),
          status: product.status,
          isFeatured: product.isFeatured,
          isAntiTarnish: product.isAntiTarnish,
          careInstructions: product.careInstructions,
          specifications: product.specifications,
          variants: product.variants.map((v) => ({
            id: v.id,
            sku: v.sku,
            name: v.name,
            priceINR: v.priceINR,
            compareAtPriceINR: v.compareAtPriceINR,
            stockQty: v.stockQty,
            lowStockThreshold: v.lowStockThreshold,
            isDefault: v.isDefault,
            isActive: v.isActive,
          })),
          images: product.images.map((img) => ({
            id: img.id,
            url: img.url,
            storageKey: img.storageKey,
            altText: img.altText ?? "",
            isPrimary: img.isPrimary,
            mimeType: img.mimeType,
            fileSizeBytes: img.fileSizeBytes,
          })),
        }}
      />

      {/* Inventory Audit Trail */}
      <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        <div className="border-b border-stone-200 px-6 py-4">
          <h2 className="font-editorial text-2xl font-semibold text-obsidian">
            Recent Inventory Audit Log
          </h2>
        </div>
        {inventoryLogs.length === 0 ? (
          <p className="px-6 py-6 text-xs text-stone-500">
            No stock adjustments recorded yet for this product.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-ivory text-[11px] uppercase tracking-wider text-stone-500">
                <tr>
                  <th className="px-6 py-2.5">SKU</th>
                  <th className="px-4 py-2.5">Change</th>
                  <th className="px-4 py-2.5">Balance After</th>
                  <th className="px-4 py-2.5">Reason</th>
                  <th className="px-4 py-2.5">Actor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {inventoryLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-6 py-2.5 font-mono text-[11px]">
                      {log.sku} ({log.variantName})
                    </td>
                    <td
                      className={`px-4 py-2.5 font-semibold ${
                        log.changeQty > 0 ? "text-emerald-700" : "text-rose-700"
                      }`}
                    >
                      {log.changeQty > 0 ? `+${log.changeQty}` : log.changeQty}
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-obsidian">
                      {log.balanceAfterQty}
                    </td>
                    <td className="px-4 py-2.5 text-stone-600">{log.reason}</td>
                    <td className="px-4 py-2.5 text-stone-500">{log.actor}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
