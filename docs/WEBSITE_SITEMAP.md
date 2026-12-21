# Website Sitemap & Information Architecture

> **Status:** Draft v1.0 — Pending Business Owner Review

---

## 1. Visual Sitemap Overview

```mermaid
flowchart TD
    Home["/ Homepage"]

    Home --> Shop["/shop All Products"]
    Home --> Col["/collections/[slug] Category & Occasion Pages"]
    Home --> Search["/search Search Results"]
    Home --> Hampers["/custom-hampers Custom Gift Hampers"]
    Home --> Cart["/cart Shopping Cart"]
    Home --> Wishlist["/wishlist Saved Items"]
    Home --> Account["/account Customer Account"]
    Home --> Support["Support & Brand Pages"]

    Col --> PDP["/products/[slug] Product Detail Page"]
    Shop --> PDP
    Search --> PDP

    Cart --> Checkout["/checkout"]
    Checkout --> Confirm["/order-confirmation/[orderNumber]"]

    Account --> AccProfile["/account/profile"]
    Account --> AccOrders["/account/orders"]
    Account --> AccAddr["/account/addresses"]
    Account --> AccWish["/account/wishlist"]
    AccOrders --> AccOrderDetail["/account/orders/[orderNumber]"]

    Support --> About["/about Brand Story"]
    Support --> Contact["/contact Contact Us"]
    Support --> Track["/track-order Public Order Tracking"]
    Support --> FAQ["/faq Frequently Asked Questions"]
    Support --> Legal["Legal & Policy Pages"]
```

---

## 2. Complete Storefront URL Structure

### 2.1 Discovery & Shopping
| Route | Page | Purpose |
| :--- | :--- | :--- |
| `/` | Homepage | Editorial hero, featured categories, bestsellers, custom hamper highlight, trust signals |
| `/shop` | Full Catalogue | All active products with multi-facet filters and sorting |
| `/collections/[slug]` | Category / Collection Page | Scoped listings (e.g., `/collections/anti-tarnish-jewellery`, `/collections/necklaces-chains`, `/collections/wedding-return-gifts`) |
| `/products/[slug]` | Product Detail Page (PDP) | Gallery, variants, price, specifications, care/shipping info, add-to-cart, related items |
| `/search` | Search Results | Keyword search results (`/search?q=...`) with filters |

### 2.2 Gifting & Customisation
| Route | Page | Purpose |
| :--- | :--- | :--- |
| `/custom-hampers` | Custom Gift Hampers | Editorial showcase + structured enquiry form for custom hampers & wedding return gifts |

### 2.3 Cart, Wishlist & Checkout
| Route | Page | Purpose |
| :--- | :--- | :--- |
| `/cart` | Shopping Cart | Full-page cart view (complements global slide-over cart drawer) |
| `/wishlist` | Wishlist | Guest or authenticated saved items |
| `/checkout` | Checkout | Address selection/entry, order summary, Indian payment gateway flow |
| `/order-confirmation/[orderNumber]` | Order Confirmation | Verified post-payment thank-you page with order summary & tracking info |

### 2.4 Customer Authentication & Account
| Route | Page | Purpose |
| :--- | :--- | :--- |
| `/login` | Sign In | Customer login |
| `/register` | Create Account | Customer registration |
| `/forgot-password` | Password Reset Request | Request reset link |
| `/reset-password` | Set New Password | Complete password reset via token |
| `/account` | Account Overview | Dashboard summary of recent orders & default address |
| `/account/orders` | Order History | Full list of customer's orders |
| `/account/orders/[orderNumber]` | Order Detail & Tracking | Itemized order details, payment status, courier & tracking timeline |
| `/account/addresses` | Saved Addresses | Add/edit/delete Indian shipping addresses |
| `/account/profile` | Profile & Security | Update name, phone, and password |
| `/account/wishlist` | Account Wishlist | Synced saved products |

### 2.5 Brand, Support & Policies
| Route | Page | Purpose |
| :--- | :--- | :--- |
| `/about` | Our Story | Brand narrative & craftsmanship promise `[Copy TBD]` |
| `/contact` | Contact & Support | Enquiry form, official contact details, WhatsApp/support hours `[TBD]` |
| `/track-order` | Track Your Order | Public order status lookup via Order Number + Email/Phone |
| `/faq` | FAQs | Shipping, returns, jewellery care, custom hampers `[Policy TBD]` |
| `/policies/shipping` | Shipping Policy | Delivery timelines, charges, pan-India coverage `[TBD]` |
| `/policies/returns` | Returns & Exchanges | Return/exchange eligibility and process `[TBD]` |
| `/policies/privacy` | Privacy Policy | Customer data handling & DPDP compliance `[TBD]` |
| `/policies/terms` | Terms & Conditions | Commercial terms of sale `[TBD]` |

---

## 3. Navigation Architecture

### 3.1 Primary Header (Desktop — Clean & Uncluttered)
- **Top Announcement Strip (Optional):** Single concise line (e.g., Pan-India shipping / custom hamper callout).
- **Main Bar:**
  - **Left:** Primary Nav Links (`Jewellery` [mega-menu], `Gifting` [mega-menu], `Custom Hampers`, `Shop All`)
  - **Center:** Brand Wordmark (`[Brand Name — TBD]`)
  - **Right:** Utility Icons (`Search`, `Account`, `Wishlist` with badge, `Cart` with item count badge)

### 3.2 Mobile Navigation
- Clean sticky header: Hamburger Menu (left) | Brand Wordmark (center) | Search + Cart icons (right).
- Slide-out navigation drawer with expandable accordions for **Jewellery**, **Gifting**, **Shop by Occasion**, plus quick links to **Wishlist**, **Account**, **Track Order**, and **Custom Hampers**.

### 3.3 Footer Structure (4 Balanced Columns)
1. **Brand Column:** Logo, short tagline `[TBD]`, social media links (Instagram, Facebook, Pinterest, WhatsApp `[TBD]`).
2. **Shop:** Anti-Tarnish Jewellery, Necklaces & Chains, Rings, Earrings, Bracelets & Bangles, Jewellery Sets, Decorative Keychains.
3. **Gifting:** Gift Hampers, Wedding Return Gifts, Birthday & Occasion Gifts, Custom Hamper Enquiry.
4. **Customer Care:** Track Order, Contact Us, FAQs, Shipping Policy, Returns & Exchanges, Privacy Policy, Terms & Conditions.
- **Bottom Bar:** Copyright notice + accepted Indian payment badges (UPI, Visa, Mastercard, RuPay, NetBanking).

---

## 4. Admin Portal Sitemap (`/admin`)

Protected by role-based access control (`ADMIN` only, excluded from search engine indexing via `robots.txt`).

| Route | Section | Purpose |
| :--- | :--- | :--- |
| `/admin` | Dashboard Overview | KPIs, recent orders, low-stock alerts, new enquiries |
| `/admin/products` | Product List | Search, filter, status toggle, quick stock view |
| `/admin/products/new` | Add Product | Full product creation form (images, variants, specs, inventory) |
| `/admin/products/[id]` | Edit Product | Update product details, pricing, stock, images |
| `/admin/categories` | Categories & Collections | Manage hierarchy, banners, slugs, display order |
| `/admin/orders` | Orders Queue | Filter/search all orders by status and date |
| `/admin/orders/[id]` | Order Detail & Fulfilment | Update status, enter courier & tracking info, view payment ref |
| `/admin/enquiries` | Custom Hampers & Contact | Manage custom gift hamper leads & support messages |
| `/admin/customers` | Customer Directory | View registered customers and their order counts |
| `/admin/banners` | Storefront Banners | Manage homepage hero & promotional banners |
| `/admin/settings` | Store Settings | Announcement bar text, contact info, low-stock threshold `[TBD]` |

---

## 5. SEO & URL Best Practices

- **Human-Readable Slugs:** Lowercase, hyphen-separated (`/products/minimalist-gold-layered-necklace`), no cryptic IDs in storefront URLs.
- **Canonical URLs:** Every filtered view points canonically to its base collection URL to prevent duplicate-content penalties.
- **Structured Data (JSON-LD):** `Organization` on Homepage, `BreadcrumbList` on Categories/PDPs, and `Product` + `Offer` on every PDP.
- **Dynamic Sitemap:** Auto-generated `/sitemap.xml` reflecting all `ACTIVE` products and categories.
