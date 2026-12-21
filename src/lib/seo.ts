import type { Metadata } from "next";
import {
  getActiveCollectionOrCategoryBySlug,
  getPublishedProductBySlug,
  type SerializedProduct,
} from "@/lib/catalog/service";

const DEFAULT_LOCAL_URL = "http://localhost:3000";

/**
 * Resolves and validates APP_URL for canonical metadata, sitemap, and JSON-LD.
 * Falls back safely to http://localhost:3000 if unset or malformed.
 */
export function getSiteUrl(override?: string | null): URL {
  const raw = (override ?? process.env.APP_URL ?? "").trim();
  if (raw) {
    try {
      const parsed = new URL(raw);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return new URL(parsed.origin);
      }
    } catch {
      // Fallback below
    }
  }
  return new URL(DEFAULT_LOCAL_URL);
}

export function buildAbsoluteUrl(
  pathname: string,
  siteUrlOverride?: string | null
): string {
  const base = getSiteUrl(siteUrlOverride);
  if (/^https?:\/\//i.test(pathname)) {
    return pathname;
  }
  const normalizedPath = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return new URL(normalizedPath, base).toString();
}

/**
 * Safely serializes JSON-LD so script-closing sequences (`</script>`), HTML
 * tags, and Unicode line separators can never break out of a <script> tag.
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

/**
 * Builds valid Schema.org Product + Offer + BreadcrumbList JSON-LD strictly
 * from live Neon PostgreSQL values. Never invents ratings, reviews, GTINs, or MPNs.
 */
export function buildProductJsonLd(
  product: SerializedProduct,
  siteUrlOverride?: string | null
) {
  const canonicalUrl = buildAbsoluteUrl(
    `/products/${product.slug}`,
    siteUrlOverride
  );
  const categoryUrl = buildAbsoluteUrl(
    `/collections/${product.category.slug}`,
    siteUrlOverride
  );
  const shopUrl = buildAbsoluteUrl("/shop", siteUrlOverride);
  const homeUrl = buildAbsoluteUrl("/", siteUrlOverride);

  const images = (
    product.images.length > 0
      ? product.images.map((img) => img.url)
      : ["/images/logo-rani-roop.png"]
  ).map((u) => buildAbsoluteUrl(u, siteUrlOverride));

  // Prefer default variant if purchasable, otherwise default variant as-is so stock/price is never misleading
  const activeOfferVariant = product.defaultVariant ?? product.variants[0] ?? null;

  const priceNumeric = activeOfferVariant
    ? (Number(BigInt(activeOfferVariant.priceInPaise)) / 100).toFixed(2)
    : (Number(BigInt(product.priceInPaise)) / 100).toFixed(2);

  const isInStock = activeOfferVariant
    ? activeOfferVariant.inStock && activeOfferVariant.stockQty > 0
    : false;

  const offer: Record<string, unknown> = {
    "@type": "Offer",
    url: canonicalUrl,
    priceCurrency: "INR",
    price: priceNumeric,
    availability: isInStock
      ? "https://schema.org/InStock"
      : "https://schema.org/OutOfStock",
    itemCondition: "https://schema.org/NewCondition",
    seller: {
      "@type": "Organization",
      name: "Rani Roop Ornaments",
    },
  };

  const productNode: Record<string, unknown> = {
    "@type": "Product",
    "@id": `${canonicalUrl}#product`,
    name: product.title,
    url: canonicalUrl,
    image: images,
    brand: {
      "@type": "Brand",
      name: "Rani Roop Ornaments",
    },
    category: product.category.name,
    offers: offer,
  };

  if (product.description || product.shortDescription) {
    productNode.description = product.description ?? product.shortDescription;
  }

  if (activeOfferVariant?.sku) {
    productNode.sku = activeOfferVariant.sku;
  }

  const breadcrumbNode = {
    "@type": "BreadcrumbList",
    "@id": `${canonicalUrl}#breadcrumb`,
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: homeUrl,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Shop",
        item: shopUrl,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: product.category.name,
        item: categoryUrl,
      },
      {
        "@type": "ListItem",
        position: 4,
        name: product.title,
        item: canonicalUrl,
      },
    ],
  };

  return {
    "@context": "https://schema.org",
    "@graph": [productNode, breadcrumbNode],
  };
}

export function buildGlobalMetadata(siteUrlOverride?: string | null): Metadata {
  return {
    metadataBase: getSiteUrl(siteUrlOverride),
    title: {
      default: "Rani Roop Ornaments — Everyday Luxury Jewellery & Gift Hampers",
      template: "%s | Rani Roop Ornaments",
    },
    description:
      "Discover everyday luxury fashion jewellery, anti-tarnish rings, pendants, necklaces, curated Lavender gift boxes, and bespoke wedding return hampers across India.",
    alternates: {
      canonical: "/",
    },
    openGraph: {
      type: "website",
      locale: "en_IN",
      siteName: "Rani Roop Ornaments",
      title: "Rani Roop Ornaments — Everyday Luxury Jewellery & Gift Hampers",
      description:
        "Discover everyday luxury fashion jewellery, anti-tarnish rings, pendants, necklaces, curated Lavender gift boxes, and bespoke wedding return hampers across India.",
      url: "/",
      images: [
        {
          url: "/images/logo-rani-roop.png",
          width: 1024,
          height: 1024,
          alt: "Rani Roop Ornaments",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: "Rani Roop Ornaments — Everyday Luxury Jewellery & Gift Hampers",
      description:
        "Everyday luxury anti-tarnish jewellery, statement earrings, stackable rings, and curated gift hampers across India.",
      images: ["/images/logo-rani-roop.png"],
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export async function buildProductMetadata(slug: string): Promise<Metadata> {
  try {
    const product = await getPublishedProductBySlug(slug);
    const description =
      product.shortDescription ??
      product.description?.slice(0, 160) ??
      `${product.title} — Rani Roop Ornaments`;
    const primaryImg =
      product.primaryImage?.url ??
      product.images[0]?.url ??
      "/images/logo-rani-roop.png";

    return {
      title: product.title,
      description,
      alternates: {
        canonical: `/products/${product.slug}`,
      },
      openGraph: {
        type: "website",
        title: `${product.title} | Rani Roop Ornaments`,
        description,
        url: `/products/${product.slug}`,
        images: [
          {
            url: primaryImg,
            alt: product.primaryImage?.altText ?? product.title,
          },
        ],
      },
      twitter: {
        card: "summary_large_image",
        title: `${product.title} | Rani Roop Ornaments`,
        description,
        images: [primaryImg],
      },
    };
  } catch {
    return {
      title: "Product Not Found",
      robots: { index: false, follow: false },
    };
  }
}

export async function buildCollectionMetadata(slug: string): Promise<Metadata> {
  const entry = await getActiveCollectionOrCategoryBySlug(slug);
  if (!entry) {
    return {
      title: "Collection Not Found",
      robots: { index: false, follow: false },
    };
  }
  const description =
    entry.description ??
    `Shop ${entry.name} from Rani Roop Ornaments across India.`;
  const ogImg = entry.bannerUrl ?? "/images/logo-rani-roop.png";

  return {
    title: entry.name,
    description,
    alternates: {
      canonical: `/collections/${entry.slug}`,
    },
    openGraph: {
      type: "website",
      title: `${entry.name} | Rani Roop Ornaments`,
      description,
      url: `/collections/${entry.slug}`,
      images: [{ url: ogImg, alt: entry.bannerAlt ?? entry.name }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${entry.name} | Rani Roop Ornaments`,
      description,
      images: [ogImg],
    },
  };
}
