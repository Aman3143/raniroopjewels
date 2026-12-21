/**
 * SAMPLE PREVIEW DATA ONLY — PHASE 1 UI DEVELOPMENT
 *
 * Strictly separated from future production database/API data.
 * Per project rules:
 * - No invented actual business prices
 * - No invented product materials or specifications
 * - No invented stock levels or unverified claims
 * - Testimonials are explicitly marked as sample placeholder copy
 */

export interface SampleCategory {
  slug: string;
  name: string;
  group: "jewellery" | "accessories" | "gifting";
  shortDescription: string;
  image: string;
  featuredOnHome: boolean;
}

export interface SampleProduct {
  id: string;
  slug: string;
  title: string;
  categorySlug: string;
  categoryName: string;
  collectionTags: string[];
  badge?: "Sample Preview" | "Anti-Tarnish Edit" | "Gifting Pick" | "Curated Set";
  /** Placeholder display label — actual INR pricing to be confirmed by business owner */
  priceLabel: string;
  shortNote: string;
  specificationsNote: string;
  careNote: string;
  image: string;
  isFeatured: boolean;
  isBestsellerPreview: boolean;
  isSampleData: true;
}

export interface SampleTestimonial {
  id: string;
  quote: string;
  author: string;
  location: string;
  occasion: string;
  isSamplePlaceholder: true;
}

export const SAMPLE_CATEGORIES: SampleCategory[] = [
  {
    slug: "anti-tarnish-jewellery",
    name: "Anti-Tarnish Jewellery",
    group: "jewellery",
    shortDescription: "Modern everyday pieces designed for lasting lustre.",
    image: "/images/spotlight-antitarnish.jpg",
    featuredOnHome: true,
  },
  {
    slug: "necklaces-chains",
    name: "Necklaces & Chains",
    group: "jewellery",
    shortDescription: "Layered chains, delicate pendants, and statement silhouettes.",
    image: "/images/cat-necklaces.jpg",
    featuredOnHome: true,
  },
  {
    slug: "rings",
    name: "Rings",
    group: "jewellery",
    shortDescription: "Sculptural, stackable, and minimalist rings for every hand.",
    image: "/images/cat-rings.jpg",
    featuredOnHome: true,
  },
  {
    slug: "earrings",
    name: "Earrings",
    group: "jewellery",
    shortDescription: "Refined hoops, luminous drops, and festive accents.",
    image: "/images/cat-earrings.jpg",
    featuredOnHome: true,
  },
  {
    slug: "bracelets-bangles",
    name: "Bracelets & Bangles",
    group: "jewellery",
    shortDescription: "Graceful cuffs, dainty chains, and wrist-stack essentials.",
    image: "/images/cat-bracelets.jpg",
    featuredOnHome: true,
  },
  {
    slug: "jewellery-sets",
    name: "Jewellery Sets",
    group: "jewellery",
    shortDescription: "Coordinated ensembles curated for celebrations and evenings.",
    image: "/images/cat-sets.jpg",
    featuredOnHome: true,
  },
  {
    slug: "decorative-keychains",
    name: "Decorative Keychains",
    group: "accessories",
    shortDescription: "Aesthetic charms and thoughtful everyday keepsakes.",
    image: "/images/cat-hampers.jpg",
    featuredOnHome: false,
  },
  {
    slug: "gift-hampers",
    name: "Gift Hampers",
    group: "gifting",
    shortDescription: "Thoughtfully boxed jewellery and keepsake gift ensembles.",
    image: "/images/cat-hampers.jpg",
    featuredOnHome: true,
  },
  {
    slug: "wedding-return-gifts",
    name: "Wedding Return Gifts",
    group: "gifting",
    shortDescription: "Graceful favours curated for weddings, mehendi, and celebrations.",
    image: "/images/spotlight-wedding.jpg",
    featuredOnHome: true,
  },
  {
    slug: "birthday-occasion-gifts",
    name: "Birthday & Occasion Gifts",
    group: "gifting",
    shortDescription: "Ready-to-gift treasures for birthdays, anniversaries, and milestones.",
    image: "/images/cat-hampers.jpg",
    featuredOnHome: false,
  },
];

export const SAMPLE_PRODUCTS: SampleProduct[] = [
  {
    id: "sample-01",
    slug: "champagne-layered-pendant-necklace",
    title: "Layered Champagne Pendant Necklace",
    categorySlug: "necklaces-chains",
    categoryName: "Necklaces & Chains",
    collectionTags: ["anti-tarnish-jewellery", "necklaces-chains"],
    badge: "Anti-Tarnish Edit",
    priceLabel: "Price TBD (Sample)",
    shortNote: "Sample preview item — final product description to be provided by Rani Roop Jewels.",
    specificationsNote: "Material, plating, dimensions, and weight will be updated upon final catalogue confirmation.",
    careNote: "Official jewellery care instructions to be confirmed by Rani Roop Jewels.",
    image: "/images/cat-necklaces.jpg",
    isFeatured: true,
    isBestsellerPreview: true,
    isSampleData: true,
  },
  {
    id: "sample-02",
    slug: "sculptural-stacking-ring-trio",
    title: "Sculptural Stacking Ring Trio",
    categorySlug: "rings",
    categoryName: "Rings",
    collectionTags: ["anti-tarnish-jewellery", "rings"],
    badge: "Anti-Tarnish Edit",
    priceLabel: "Price TBD (Sample)",
    shortNote: "Sample preview item — final sizing and finish details to be confirmed.",
    specificationsNote: "Ring size options, finish, and specifications will be populated from live inventory.",
    careNote: "Official jewellery care instructions to be confirmed by Rani Roop Jewels.",
    image: "/images/cat-rings.jpg",
    isFeatured: true,
    isBestsellerPreview: true,
    isSampleData: true,
  },
  {
    id: "sample-03",
    slug: "pearl-drop-teardrop-hoops",
    title: "Luminous Pearl Drop Hoops",
    categorySlug: "earrings",
    categoryName: "Earrings",
    collectionTags: ["earrings", "anti-tarnish-jewellery"],
    badge: "Sample Preview",
    priceLabel: "Price TBD (Sample)",
    shortNote: "Sample preview item — final weight, clasp type, and details to be confirmed.",
    specificationsNote: "Earring dimensions and finish details will be updated before launch.",
    careNote: "Official jewellery care instructions to be confirmed by Rani Roop Jewels.",
    image: "/images/cat-earrings.jpg",
    isFeatured: true,
    isBestsellerPreview: true,
    isSampleData: true,
  },
  {
    id: "sample-04",
    slug: "minimalist-cuff-chain-bracelet-duo",
    title: "Grace Cuff & Dainty Chain Duo",
    categorySlug: "bracelets-bangles",
    categoryName: "Bracelets & Bangles",
    collectionTags: ["bracelets-bangles", "anti-tarnish-jewellery"],
    badge: "Anti-Tarnish Edit",
    priceLabel: "Price TBD (Sample)",
    shortNote: "Sample preview item — wrist sizing and finish details to be confirmed.",
    specificationsNote: "Bracelet specifications and closure details will be updated upon catalogue finalisation.",
    careNote: "Official jewellery care instructions to be confirmed by Rani Roop Jewels.",
    image: "/images/cat-bracelets.jpg",
    isFeatured: true,
    isBestsellerPreview: false,
    isSampleData: true,
  },
  {
    id: "sample-05",
    slug: "celebration-choker-earring-set",
    title: "Celebration Choker & Drop Set",
    categorySlug: "jewellery-sets",
    categoryName: "Jewellery Sets",
    collectionTags: ["jewellery-sets", "wedding-return-gifts"],
    badge: "Curated Set",
    priceLabel: "Price TBD (Sample)",
    shortNote: "Sample preview item — set contents and finish details to be confirmed.",
    specificationsNote: "Exact piece count, dimensions, and packaging details will be confirmed before launch.",
    careNote: "Official jewellery care instructions to be confirmed by Rani Roop Jewels.",
    image: "/images/cat-sets.jpg",
    isFeatured: false,
    isBestsellerPreview: true,
    isSampleData: true,
  },
  {
    id: "sample-06",
    slug: "signature-keepsake-gift-hamper",
    title: "Signature Keepsake Gift Hamper",
    categorySlug: "gift-hampers",
    categoryName: "Gift Hampers",
    collectionTags: ["gift-hampers", "birthday-occasion-gifts", "decorative-keychains"],
    badge: "Gifting Pick",
    priceLabel: "Price TBD (Sample)",
    shortNote: "Sample preview hamper — customizable contents and box options to be confirmed.",
    specificationsNote: "Hamper inclusions, box dimensions, and gift note options will be finalised by the business owner.",
    careNote: "Customisation and lead-time details available via Custom Gift Hamper Enquiry.",
    image: "/images/cat-hampers.jpg",
    isFeatured: false,
    isBestsellerPreview: true,
    isSampleData: true,
  },
  {
    id: "sample-07",
    slug: "everyday-solitaire-chain-necklace",
    title: "Everyday Minimalist Chain",
    categorySlug: "anti-tarnish-jewellery",
    categoryName: "Anti-Tarnish Jewellery",
    collectionTags: ["anti-tarnish-jewellery", "necklaces-chains"],
    badge: "Anti-Tarnish Edit",
    priceLabel: "Price TBD (Sample)",
    shortNote: "Sample preview item — chain length and finish specifications to be confirmed.",
    specificationsNote: "Final specifications and pricing will be managed via the Admin Portal.",
    careNote: "Official jewellery care instructions to be confirmed by Rani Roop Jewels.",
    image: "/images/spotlight-antitarnish.jpg",
    isFeatured: false,
    isBestsellerPreview: true,
    isSampleData: true,
  },
  {
    id: "sample-08",
    slug: "rose-ribbon-wedding-favour-box",
    title: "Rose Ribbon Wedding Favour Box",
    categorySlug: "wedding-return-gifts",
    categoryName: "Wedding Return Gifts",
    collectionTags: ["wedding-return-gifts", "gift-hampers"],
    badge: "Gifting Pick",
    priceLabel: "Custom Quote / TBD",
    shortNote: "Sample preview item — ideal for wedding return gifts and celebratory bulk orders.",
    specificationsNote: "Minimum order quantities, custom ribbon/card options, and pricing to be confirmed.",
    careNote: "Enquire via our Custom Gift Hampers page for personalised wedding assortments.",
    image: "/images/spotlight-wedding.jpg",
    isFeatured: false,
    isBestsellerPreview: false,
    isSampleData: true,
  },
];

export const WHY_SHOP_PILLARS = [
  {
    title: "Curated Boutique Aesthetic",
    description:
      "Every piece and gift box is thoughtfully selected for modern Indian celebrations and effortless everyday styling.",
  },
  {
    title: "Anti-Tarnish Collection",
    description:
      "Dedicated everyday fashion jewellery selections designed to keep their refined finish through regular wear.",
  },
  {
    title: "Bespoke Gifting & Hampers",
    description:
      "From single birthday keepsakes to coordinated wedding return gifts, tailored hampers are available on enquiry.",
  },
  {
    title: "Pan-India Delivery & Support",
    description:
      "Serving shoppers across India with transparent order tracking and attentive customer support.",
  },
] as const;

export const SAMPLE_TESTIMONIALS: SampleTestimonial[] = [
  {
    id: "sample-t1",
    quote:
      "Sample placeholder review: The presentation feels like opening a boutique keepsake box. Everything from the jewellery finish to the ribbon packaging looks refined and thoughtful.",
    author: "Aanya S.",
    location: "Mumbai",
    occasion: "Everyday Jewellery",
    isSamplePlaceholder: true,
  },
  {
    id: "sample-t2",
    quote:
      "Sample placeholder review: We enquired for coordinated wedding return gifts and loved how seamlessly the curated boxes matched our ceremony palette.",
    author: "Meera K.",
    location: "Jaipur",
    occasion: "Wedding Return Gifts",
    isSamplePlaceholder: true,
  },
  {
    id: "sample-t3",
    quote:
      "Sample placeholder review: A wonderful destination when you want a meaningful birthday gift hamper without spending hours searching across cluttered marketplaces.",
    author: "Rohan M.",
    location: "Bengaluru",
    occasion: "Birthday Gifting",
    isSamplePlaceholder: true,
  },
];

export const NAV_JEWELLERY_LINKS = SAMPLE_CATEGORIES.filter(
  (c) => c.group === "jewellery" || c.group === "accessories"
);

export const NAV_GIFTING_LINKS = SAMPLE_CATEGORIES.filter(
  (c) => c.group === "gifting"
);

export function getCategoryBySlug(slug: string): SampleCategory | undefined {
  return SAMPLE_CATEGORIES.find((c) => c.slug === slug);
}

export function getProductBySlug(slug: string): SampleProduct | undefined {
  return SAMPLE_PRODUCTS.find((p) => p.slug === slug);
}

export function getProductsByCategory(slug: string): SampleProduct[] {
  return SAMPLE_PRODUCTS.filter(
    (p) => p.categorySlug === slug || p.collectionTags.includes(slug)
  );
}
