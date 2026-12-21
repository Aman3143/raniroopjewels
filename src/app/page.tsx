import React from "react";
import { HeroCarousel } from "@/components/home/HeroCarousel";
import { TrustStrip } from "@/components/home/TrustStrip";
import { CategoryGrid } from "@/components/home/CategoryGrid";
import { CollectionsGrid } from "@/components/home/CollectionsGrid";
import { ProductCatalog } from "@/components/home/ProductCatalog";
import { GiftingSpotlights } from "@/components/home/GiftingSpotlights";
import { NewsletterBanner } from "@/components/home/NewsletterBanner";
import { getActiveStorefrontHomeData } from "@/lib/admin/banners";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const homeData = await getActiveStorefrontHomeData();

  return (
    <>
      <HeroCarousel banners={homeData.heroBanners} />
      <TrustStrip />
      <CategoryGrid categories={homeData.categories} />
      <CollectionsGrid />
      <ProductCatalog />
      <GiftingSpotlights spotlights={homeData.giftingSpotlights} />
      <NewsletterBanner />
    </>
  );
}
