import React from "react";
import { listAdminBanners } from "@/lib/admin/banners";
import { getActiveStorageProvider } from "@/lib/media/storage";
import {
  AdminBannersClient,
  type SerializedBanner,
} from "@/components/admin/AdminBannersClient";

export const dynamic = "force-dynamic";

export default async function AdminBannersPage() {
  const banners = await listAdminBanners();
  const serialized: SerializedBanner[] = JSON.parse(JSON.stringify(banners));

  return (
    <AdminBannersClient
      initialBanners={serialized}
      storageProvider={getActiveStorageProvider()}
    />
  );
}
