/**
 * Rani Roop Ornaments — Separated Product & Merchandising Catalogue Module
 * Combines the owner's 10 core products with 6 additional curated boutique pieces
 * using our generated high-contrast studio photography.
 */

export interface CategoryCardItem {
  id: string;
  label: string;
  img: string;
}

export interface ProductItem {
  id: string;
  name: string;
  category: string;
  price: number;
  mrp: number;
  rating: number;
  reviews: number;
  badge: string;
  shipsText: string;
  img: string;
  finishes: string[];
  desc: string;
  isAntiTarnish?: boolean;
}

export const FREE_SHIPPING_THRESHOLD = 599;
export const STANDARD_SHIPPING = 49;
export const GIFT_WRAP_PRICE = 49;

export const PROMOS = [
  {
    prefix: "FREE Shipping on orders above ₹599 · Use code ",
    highlight: "SPARKLE10",
    suffix: " for Extra 10% OFF",
  },
  {
    prefix: "Wedding Return Gift Hampers starting at ",
    highlight: "₹299",
    suffix: " — Custom Bulk Orders Open",
  },
  {
    prefix: "Trending: ",
    highlight: "Lavender Delight Box",
    suffix: " at ₹599 + Free Shipping Pan-India",
  },
] as const;

export const CATEGORY_CARDS: CategoryCardItem[] = [
  { id: "Rings", label: "Charming Rings", img: "/images/rr/img_11.jpg" },
  { id: "Pendants", label: "Pretty Pendants", img: "/images/rr/img_7.jpg" },
  { id: "Chains", label: "Chains of Charm", img: "/images/rr/img_10.jpg" },
  { id: "Necklaces", label: "Dreamy Necklaces", img: "/images/rr/img_0.jpg" },
  { id: "Earrings", label: "Versatile Earrings", img: "/images/rr/img_6.jpg" },
  { id: "Bracelets", label: "Stylish Bracelets", img: "/images/rr/img_5.jpg" },
];

export const ALL_FILTER_CATS = [
  "all",
  "Rings",
  "Pendants",
  "Chains",
  "Necklaces",
  "Earrings",
  "Bracelets",
  "Gift Boxes",
  "Sets",
] as const;

export const FINISH_COLORS: Record<string, string> = {
  Gold: "#D4AF37",
  Silver: "#C0C5CE",
  "Rose Gold": "#D89B8B",
  "Pearl White": "#F1EEE7",
  "Lavender Ribbon": "#C6AEE7",
  "Ivory Ribbon": "#F3EBDC",
  "Silver & Blue": "#2B55A3",
  "Gold & Blue": "#1E40AF",
  "Midnight & Gold": "#172554",
  "Ivory & Gold": "#E6D5B8",
};

export const PRODUCTS: ProductItem[] = [
  // Owner's 10 core products from rani_roop_jewels HTML
  {
    id: "rr-01",
    name: "Aurelia Solitaire Cutout Ring",
    category: "Rings",
    price: 199,
    mrp: 399,
    rating: 4.9,
    reviews: 84,
    badge: "Bestseller",
    shipsText: "Ships in 24 hrs",
    img: "/images/rr/img_11.jpg",
    finishes: ["Gold", "Silver", "Rose Gold"],
    desc: "Open circular-band solitaire ring topped with a high-sparkle round crystal. Adjustable fit for effortless everyday wear.",
    isAntiTarnish: true,
  },
  {
    id: "rr-02",
    name: "Prism Dual-Pavé Bar Pendant",
    category: "Pendants",
    price: 220,
    mrp: 449,
    rating: 4.8,
    reviews: 62,
    badge: "Trending",
    shipsText: "Ships in 24 hrs",
    img: "/images/rr/img_7.jpg",
    finishes: ["Rose Gold", "Gold"],
    desc: "Minimalist geometric bar pendant inlaid with contrasting obsidian-black and clear micro-pavé crystals on a fine silver-tone chain.",
    isAntiTarnish: true,
  },
  {
    id: "rr-03",
    name: "Mother-of-Pearl Clover Necklace",
    category: "Necklaces",
    price: 299,
    mrp: 599,
    rating: 4.9,
    reviews: 118,
    badge: "Most Loved",
    shipsText: "Ships in 24 hrs",
    img: "/images/rr/img_12.jpg",
    finishes: ["Pearl White", "Gold"],
    desc: "Five iridescent four-leaf clover charms suspended on a delicate gold-tone link chain with an adjustable lobster clasp.",
    isAntiTarnish: true,
  },
  {
    id: "rr-04",
    name: "Celestial Wing Pearl Necklace",
    category: "Necklaces",
    price: 279,
    mrp: 549,
    rating: 4.8,
    reviews: 54,
    badge: "New Drop",
    shipsText: "Ships in 24 hrs",
    img: "/images/rr/img_0.jpg",
    finishes: ["Rose Gold", "Gold"],
    desc: "Sculpted angel-wing crystal pendant paired with twin dainty pearl accents along a sleek rose-gold chain.",
  },
  {
    id: "rr-05",
    name: "Amethyst Deco Drop Earrings",
    category: "Earrings",
    price: 249,
    mrp: 499,
    rating: 4.7,
    reviews: 41,
    badge: "Party Edit",
    shipsText: "Ships in 2 days",
    img: "/images/rr/img_6.jpg",
    finishes: ["Rose Gold", "Silver"],
    desc: "Geometric halo drops showcasing faceted royal amethyst-toned stones framed with delicate shimmering accents.",
  },
  {
    id: "rr-06",
    name: "Sculpted Nail Cuff & Pavé Bangle Duo",
    category: "Bracelets",
    price: 349,
    mrp: 699,
    rating: 4.9,
    reviews: 95,
    badge: "Combo Value",
    shipsText: "Ships in 24 hrs",
    img: "/images/rr/img_5.jpg",
    finishes: ["Silver", "Gold", "Rose Gold"],
    desc: "Two-piece minimalist wrist stack: one sleek open nail cuff paired with a slim crystal-lined eternity bangle.",
    isAntiTarnish: true,
  },
  {
    id: "rr-07",
    name: "Flat Herringbone Gold Snake Chain",
    category: "Chains",
    price: 199,
    mrp: 399,
    rating: 4.8,
    reviews: 73,
    badge: "Under ₹249",
    shipsText: "Ships in 24 hrs",
    img: "/images/rr/img_10.jpg",
    finishes: ["Gold", "Silver"],
    desc: "Fluid flat herringbone snake chain designed to drape smoothly solo or layered beneath your favourite pendant.",
    isAntiTarnish: true,
  },
  {
    id: "rr-08",
    name: "Lavender Delight Gift Box",
    category: "Gift Boxes",
    price: 599,
    mrp: 999,
    rating: 5.0,
    reviews: 142,
    badge: "Free Shipping",
    shipsText: "Gift Ready",
    img: "/images/rr/img_2.jpg",
    finishes: ["Lavender Ribbon", "Ivory Ribbon"],
    desc: "Curated pastel keepsake box with bow stud earrings, butterfly pendant necklace, gold cuff, beaded bracelet & satin bow.",
  },
  {
    id: "rr-09",
    name: "Royal Sapphire 4-Piece Set",
    category: "Sets",
    price: 499,
    mrp: 949,
    rating: 4.9,
    reviews: 48,
    badge: "Occasion Pick",
    shipsText: "Ships in 2 days",
    img: "/images/rr/img_9.jpg",
    finishes: ["Silver & Blue", "Gold & Blue"],
    desc: "Coordinated 4-piece ensemble featuring a teardrop sapphire-crystal necklace, drop earrings, bracelet & solitaire ring.",
  },
  {
    id: "rr-10",
    name: "Wedding Return Gift Hamper (Single Sample)",
    category: "Gift Boxes",
    price: 299,
    mrp: 499,
    rating: 4.9,
    reviews: 67,
    badge: "Bulk Ready",
    shipsText: "Customisable",
    img: "/images/rr/img_13.jpg",
    finishes: ["Midnight & Gold", "Ivory & Gold"],
    desc: "Sample return gift hamper with fairy lights, velvet jewellery pouches & keepsake pendant box. Message us for bulk pricing.",
  },

  // Enriched boutique additions using our generated high-contrast & studio images
  {
    id: "rr-11",
    name: "Rose-Gold Pearl Halo Pendant Necklace",
    category: "Necklaces",
    price: 329,
    mrp: 649,
    rating: 4.9,
    reviews: 36,
    badge: "Anti-Tarnish",
    shipsText: "Ships in 24 hrs",
    img: "/images/cat-necklaces.jpg",
    finishes: ["Rose Gold", "Gold"],
    desc: "Dainty luminous pearl pendant accented with subtle micro-crystals on a fine rose-gold everyday chain.",
    isAntiTarnish: true,
  },
  {
    id: "rr-12",
    name: "Imperial Stacking Solitaire Ring Trio",
    category: "Rings",
    price: 249,
    mrp: 499,
    rating: 4.8,
    reviews: 52,
    badge: "Anti-Tarnish",
    shipsText: "Ships in 24 hrs",
    img: "/images/cat-rings.jpg",
    finishes: ["Gold", "Rose Gold"],
    desc: "Three coordinated minimalist bands—one solitaire centerpiece paired with two sleek pavé stacking rings.",
    isAntiTarnish: true,
  },
  {
    id: "rr-13",
    name: "Festive Champagne Choker & Drop Set",
    category: "Sets",
    price: 699,
    mrp: 1299,
    rating: 4.9,
    reviews: 29,
    badge: "Festive Edit",
    shipsText: "Ships in 2 days",
    img: "/images/cat-sets.jpg",
    finishes: ["Gold", "Rose Gold"],
    desc: "Regal modern Indian champagne-gold choker necklace paired with matching luminous drop earrings for weddings and evenings.",
  },
  {
    id: "rr-14",
    name: "Luminous Pearl Teardrop Hoops",
    category: "Earrings",
    price: 229,
    mrp: 449,
    rating: 4.8,
    reviews: 44,
    badge: "Under ₹249",
    shipsText: "Ships in 24 hrs",
    img: "/images/cat-earrings.jpg",
    finishes: ["Gold", "Pearl White"],
    desc: "Feather-light sculptural teardrop hoops finished with delicate freshwater-style pearl accents for effortless daily elegance.",
    isAntiTarnish: true,
  },
  {
    id: "rr-15",
    name: "Grace Sculpted Cuff & Link Bracelet",
    category: "Bracelets",
    price: 299,
    mrp: 599,
    rating: 4.8,
    reviews: 31,
    badge: "Everyday Luxe",
    shipsText: "Ships in 24 hrs",
    img: "/images/cat-bracelets.jpg",
    finishes: ["Gold", "Rose Gold"],
    desc: "Polished everyday open cuff paired with a fine link bracelet designed for clean, modern wrist layering.",
    isAntiTarnish: true,
  },
  {
    id: "rr-16",
    name: "Signature Keepsake & Pearl Keychain Hamper",
    category: "Gift Boxes",
    price: 499,
    mrp: 899,
    rating: 4.9,
    reviews: 38,
    badge: "Gifting Pick",
    shipsText: "Gift Ready",
    img: "/images/cat-hampers.jpg",
    finishes: ["Ivory Ribbon", "Ivory & Gold"],
    desc: "Curated cream keepsake box featuring a velvet jewellery pouch, decorative pearl-and-gold bag charm keychain, and champagne ribbon.",
  },
];

export function formatINR(num: number): string {
  return "₹" + Math.round(num).toLocaleString("en-IN");
}
