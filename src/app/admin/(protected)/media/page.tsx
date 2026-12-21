import React from "react";
import { prisma } from "@/lib/db";
import { listMediaLibrary } from "@/lib/media/service";
import {
  listAdminCategories,
  listAdminCollections,
} from "@/lib/admin/taxonomy";
import {
  AdminMediaTaxonomyClient,
  type SerializedAdminCategory,
  type SerializedAdminCollection,
  type SerializedMediaAsset,
} from "@/components/admin/AdminMediaTaxonomyClient";

export const dynamic = "force-dynamic";

export default async function AdminMediaPage() {
  const [media, categories, collections, products] = await Promise.all([
    listMediaLibrary(),
    listAdminCategories(),
    listAdminCollections(),
    prisma.product.findMany({
      select: { id: true, title: true },
      orderBy: { title: "asc" },
      take: 200,
    }),
  ]);

  return (
    <AdminMediaTaxonomyClient
      initialProvider={media.provider}
      initialMigrationPending={media.migrationPending}
      initialAssets={JSON.parse(JSON.stringify(media.assets)) as SerializedMediaAsset[]}
      initialCategories={
        JSON.parse(JSON.stringify(categories)) as SerializedAdminCategory[]
      }
      initialCollections={
        JSON.parse(JSON.stringify(collections)) as SerializedAdminCollection[]
      }
      allProducts={products}
    />
  );
}
