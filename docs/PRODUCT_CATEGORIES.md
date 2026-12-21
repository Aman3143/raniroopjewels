# Product Category Hierarchy & Merchandising Taxonomy

> **Status:** Draft v1.0 — Pending Business Owner Confirmation  
> **Note:** No product prices, materials, or specifications are invented in this document. Attribute slots are structural placeholders to be populated with verified business data.

---

## 1. Taxonomy Design Philosophy

A premium jewellery and gifting boutique must avoid deep, confusing trees. We recommend a **2-tier primary category structure** (for clean URLs and navigation) paired with **cross-cutting Curated Collections & Occasion Tags** (so a single product—such as an anti-tarnish pendant necklace—can appear in *Necklaces & Chains*, *Anti-Tarnish Jewellery*, and *Birthday Gifts* without duplicating inventory).

---

## 2. Primary Category Hierarchy

### Tier 1: Jewellery (`/collections/jewellery`)
| Tier 2 Category | URL Slug | Scope / Notes |
| :--- | :--- | :--- |
| **Anti-Tarnish Jewellery** | `/collections/anti-tarnish-jewellery` | Signature daily-wear anti-tarnish collection *(can operate as both a featured collection and a product attribute)* |
| **Necklaces & Chains** | `/collections/necklaces-chains` | Pendants, layered chains, chokers, statement necklaces |
| **Rings** | `/collections/rings` | Minimalist, statement, stackable, adjustable rings |
| **Earrings** | `/collections/earrings` | Studs, hoops, drops, jhumkas, festive earrings |
| **Bracelets & Bangles** | `/collections/bracelets-bangles` | Cuffs, charm bracelets, tennis bracelets, bangles |
| **Jewellery Sets** | `/collections/jewellery-sets` | Coordinated necklace + earring sets, festive/bridal-guest sets |

### Tier 1: Accessories & Keepsakes (`/collections/accessories`)
| Tier 2 Category | URL Slug | Scope / Notes |
| :--- | :--- | :--- |
| **Decorative Keychains** | `/collections/decorative-keychains` | Bag charms, aesthetic keychains, gifting keychains |

### Tier 1: Gifting (`/collections/gifting`)
| Tier 2 Category | URL Slug | Scope / Notes |
| :--- | :--- | :--- |
| **Gift Hampers** | `/collections/gift-hampers` | Ready-to-ship curated hampers (jewellery + keepsake combos) |
| **Wedding Return Gifts** | `/collections/wedding-return-gifts` | Favours & return gift sets for weddings, mehendi, haldi, sangeet |
| **Birthday & Special Occasion Gifts** | `/collections/birthday-occasion-gifts` | Curated gifts for birthdays, anniversaries, milestones |
| **Custom Gift Hampers** *(Link)* | `/custom-hampers` | Routes to bespoke hamper enquiry page |

---

## 3. Cross-Cutting Collections & Occasion Tags

Products belong to **one Primary Category** (for clean breadcrumbs and reporting) and can be linked to **multiple Collections / Occasions** for merchandising:

### 3.1 Shop by Occasion
- **Everyday & Minimal**
- **Weddings & Return Gifts**
- **Birthdays & Anniversaries**
- **Festive & Celebrations** *(e.g., Diwali, Raksha Bandhan — configurable in Admin)*

### 3.2 Merchandising Collections
- **New Arrivals**
- **Bestsellers**
- **Anti-Tarnish Edit**
- **Gifts Under `₹[TBD]`** *(price tiers to be defined by business owner)*

---

## 4. Product Attribute & Filter Schema (Structural Only)

Actual values will be entered by the business owner in the Admin Portal. The data model supports structured attributes for filtering and PDP specification tables:

| Attribute / Facet | Purpose | Example Placeholder Values (`[TBD — Owner to Confirm]`) |
| :--- | :--- | :--- |
| **Tarnish Resistance** | Filter & PDP Badge | `[TBD — e.g., Anti-Tarnish / Standard Fashion]` |
| **Finish / Tone** | Variant or Filter | `[TBD — e.g., Gold Tone, Rose Gold Tone, Silver Tone]` |
| **Size / Fit** | Variant Selector | `[TBD — e.g., Adjustable, Free Size, Ring Sizes]` |
| **Occasion** | Multi-select Filter | Wedding, Birthday, Everyday, Festive |
| **Product Type** | Category Filter | Necklace, Ring, Earring, Bracelet, Set, Keychain, Hamper |
| **Availability** | Stock Filter | In Stock / Out of Stock |
| **Price Range** | Range Filter | Dynamic min–max based on active catalogue prices in INR |
| **Specification Table** | PDP Accordion (Key-Value JSON) | Base Material, Plating, Dimensions, Weight, Care Instructions, Box Contents — *all entered per product by Admin* |

---

## 5. Sorting & Merchandising Rules

- **Default Sort:** `Featured` (respects manual merchandising priority + newest active items).
- **Available Sorts:** `Featured`, `Newest First`, `Price: Low to High`, `Price: High to Low`.
- **Out-of-Stock Handling:** Out-of-stock items remain visible (for SEO and demand visibility) with a subtle `Sold Out` badge and are pushed to the end of default listings unless filtered out.

---

## 6. Category Decisions Requiring Business-Owner Confirmation

1. **Anti-Tarnish Positioning:** Should *Anti-Tarnish Jewellery* be a standalone top-level menu item, a sub-category under Jewellery, or a filter/collection across all jewellery types? *(Current recommendation: Featured Collection + prominent filter & badge so an anti-tarnish ring appears in both Rings and Anti-Tarnish.)*
2. **Price-Based Gifting Tiers:** Would you like "Shop Gifts by Budget" links in the Gifting menu? If yes, please provide your exact INR brackets.
3. **Wedding Return Gifts Checkout Mode:** Will wedding return gifts have fixed pack sizes purchasable directly online, or are they primarily enquiry-based via `/custom-hampers`, or both?
4. **Sub-Categories Needed at Launch:** Are Tier 3 sub-categories (e.g., Studs vs. Hoops under Earrings) needed immediately, or should we launch with clean Tier 2 categories until SKU count grows?
