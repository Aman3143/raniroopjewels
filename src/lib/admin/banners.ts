import { BannerPlacement, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { AppError } from "@/lib/errors";
import {
  bannerPayloadSchema,
  updateBannerSchema,
} from "@/lib/validation/phase6";

export async function listAdminBanners(placement?: string) {
  const where: Prisma.BannerWhereInput = {};
  if (placement && placement !== "all") {
    where.placement = placement as BannerPlacement;
  }
  return prisma.banner.findMany({
    where,
    orderBy: [{ placement: "asc" }, { sortOrder: "asc" }, { createdAt: "desc" }],
  });
}

export async function createAdminBanner(input: unknown) {
  const data = bannerPayloadSchema.parse(input);
  return prisma.banner.create({
    data: {
      placement: data.placement as BannerPlacement,
      title: data.title,
      subtitle: data.subtitle ?? null,
      badgeText: data.badgeText ?? null,
      ctaText: data.ctaText ?? null,
      ctaLink: data.ctaLink ?? null,
      desktopImageUrl: data.desktopImageUrl,
      desktopStorageKey: data.desktopStorageKey ?? null,
      mobileImageUrl: data.mobileImageUrl ?? null,
      mobileStorageKey: data.mobileStorageKey ?? null,
      altText: data.altText ?? null,
      sortOrder: data.sortOrder,
      isActive: data.isActive,
    },
  });
}

export async function updateAdminBanner(id: string, input: unknown) {
  const data = updateBannerSchema.parse(input);
  const existing = await prisma.banner.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError("Banner not found.", 404, "BANNER_NOT_FOUND");
  }

  return prisma.banner.update({
    where: { id },
    data: {
      ...(data.placement !== undefined
        ? { placement: data.placement as BannerPlacement }
        : {}),
      ...(data.title !== undefined ? { title: data.title } : {}),
      ...(data.subtitle !== undefined ? { subtitle: data.subtitle } : {}),
      ...(data.badgeText !== undefined ? { badgeText: data.badgeText } : {}),
      ...(data.ctaText !== undefined ? { ctaText: data.ctaText } : {}),
      ...(data.ctaLink !== undefined ? { ctaLink: data.ctaLink } : {}),
      ...(data.desktopImageUrl !== undefined
        ? { desktopImageUrl: data.desktopImageUrl }
        : {}),
      ...(data.desktopStorageKey !== undefined
        ? { desktopStorageKey: data.desktopStorageKey }
        : {}),
      ...(data.mobileImageUrl !== undefined
        ? { mobileImageUrl: data.mobileImageUrl }
        : {}),
      ...(data.mobileStorageKey !== undefined
        ? { mobileStorageKey: data.mobileStorageKey }
        : {}),
      ...(data.altText !== undefined ? { altText: data.altText } : {}),
      ...(data.sortOrder !== undefined ? { sortOrder: data.sortOrder } : {}),
      ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
    },
  });
}

export async function deleteAdminBanner(id: string) {
  const existing = await prisma.banner.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError("Banner not found.", 404, "BANNER_NOT_FOUND");
  }
  await prisma.banner.delete({ where: { id } });
  return { deletedId: id };
}

export interface StorefrontHomeBanner {
  id: string;
  placement: string;
  title: string;
  subtitle: string | null;
  badgeText: string | null;
  ctaText: string | null;
  ctaLink: string | null;
  desktopImageUrl: string;
  mobileImageUrl: string | null;
  altText: string | null;
  sortOrder: number;
}

export interface StorefrontHomeCategory {
  id: string;
  name: string;
  slug: string;
  imageUrl: string | null;
  imageAlt: string | null;
  sortOrder: number;
}

export interface StorefrontHomeCollection {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  bannerUrl: string | null;
  bannerAlt: string | null;
}

/**
 * Fetches ONLY active storefront homepage banners, categories, and collections
 * from Neon PostgreSQL. Gracefully falls back if DB is unreachable or migration
 * is pending so the boutique homepage never breaks.
 */
export async function getActiveStorefrontHomeData(): Promise<{
  heroBanners: StorefrontHomeBanner[];
  featuredEditBanners: StorefrontHomeBanner[];
  giftingSpotlights: StorefrontHomeBanner[];
  categories: StorefrontHomeCategory[];
  collections: StorefrontHomeCollection[];
}> {
  try {
    const [banners, categories] = await Promise.all([
      prisma.banner.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
        select: {
          id: true,
          placement: true,
          title: true,
          subtitle: true,
          badgeText: true,
          ctaText: true,
          ctaLink: true,
          desktopImageUrl: true,
          mobileImageUrl: true,
          altText: true,
          sortOrder: true,
        },
      }),
      prisma.category.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        take: 6,
        select: {
          id: true,
          name: true,
          slug: true,
          imageUrl: true,
          imageAlt: true,
          sortOrder: true,
        },
      }),
    ]);

    let collections: StorefrontHomeCollection[] = [];
    try {
      collections = await prisma.collection.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        take: 4,
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
          bannerUrl: true,
          bannerAlt: true,
        },
      });
    } catch {
      collections = await prisma.collection.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
        take: 4,
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
          bannerUrl: true,
          bannerAlt: true,
        },
      });
    }

    return {
      heroBanners: banners.filter((b) => b.placement === "HERO"),
      featuredEditBanners: banners.filter((b) => b.placement === "FEATURED_EDIT"),
      giftingSpotlights: banners.filter(
        (b) => b.placement === "GIFTING_SPOTLIGHT"
      ),
      categories,
      collections,
    };
  } catch {
    return {
      heroBanners: [],
      featuredEditBanners: [],
      giftingSpotlights: [],
      categories: [],
      collections: [],
    };
  }
}
