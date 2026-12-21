import React from "react";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { isCloudStorageConfigured } from "@/lib/media/storage";
import { ProductForm } from "@/components/admin/ProductForm";

export const dynamic = "force-dynamic";

export default async function AdminNewProductPage() {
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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-champagne">
            Catalogue Management
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-semibold text-obsidian sm:text-4xl">
            Add New Product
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
        mode="create"
        categories={categories}
        collections={collections}
        cloudStorageConfigured={isCloudStorageConfigured()}
      />
    </div>
  );
}
