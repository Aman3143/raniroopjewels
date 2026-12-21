# Project Requirements Specification

> **Status:** Draft v1.0 — Pending Business Owner Approval  
> **Scope:** Commercial Jewellery & Gifting E-Commerce Platform (India)

---

## 1. Project Scope

### 1.1 In-Scope (Initial Commercial Release — MVP)
All 16 core modules requested by the business:
1. Homepage
2. Product Catalogue
3. Product Categories
4. Product Detail Pages (PDP)
5. Product Search & Filtering
6. Shopping Cart
7. Wishlist
8. Customer Registration & Login
9. Checkout (with Indian Payment Gateway integration)
10. Customer Account Dashboard
11. Order History & Tracking
12. Contact & Customer Support
13. Custom Gift Hamper Enquiry
14. Admin Dashboard
15. Product & Inventory Management
16. Order Management

### 1.2 Out-of-Scope for Initial Release (Planned for Post-Launch Phases)
- Native iOS / Android mobile apps (covered initially via responsive web / PWA-ready design)
- Automated marketplace two-way sync (Amazon, Flipkart, Myntra) — database will be prepared, connectors deferred
- Multi-currency / international checkout (India INR first unless confirmed otherwise)
- Loyalty points / referral wallet engine
- Live chat widget (WhatsApp link / contact form covers MVP)
- Automated courier label generation API (manual tracking ID entry in Admin for MVP; Shiprocket/Delhivery webhook integration in Phase 2)

---

## 2. Functional Requirements Summary

| ID | Module | Core Functional Requirements |
| :--- | :--- | :--- |
| **FR-01** | Homepage | Hero promotional banner(s), featured categories, bestseller/new-arrival showcases, custom hamper callout, brand trust highlights, newsletter/social strip. |
| **FR-02** | Product Catalogue | Paginated/load-more grid of all active products with hover alternate image, title, price, availability badge, quick-wishlist toggle, and clean sorting. |
| **FR-03** | Product Categories | Dedicated landing pages for each category and sub-category with category banner, description, breadcrumbs, and scoped filters. |
| **FR-04** | Product Detail Page | Multi-image gallery with zoom, variant selector (if applicable), price display, stock status, structured specifications, care/shipping/return accordions, add-to-cart, wishlist, and related products. |
| **FR-05** | Search & Filtering | Instant/debounced keyword search (name, category, tags, SKU) plus multi-facet filtering (category, price range, occasion, availability, attributes) and sorting (newest, price low-high, price high-low, featured). |
| **FR-06** | Shopping Cart | Slide-over cart drawer + full `/cart` page; add/update/remove items, stock validation, subtotal calculation, optional gift note field (pending policy), persistent cart for guests (cookie/local) and logged-in users (DB). |
| **FR-07** | Wishlist | Save/remove favourite products; synced to account when logged in, persisted locally for guests with merge on login; one-click "Move to Cart". |
| **FR-08** | Customer Auth | Email/password registration and login, email verification / password reset flow, secure HTTP-only session cookies, optional guest checkout `[TBD — confirm with owner]`. |
| **FR-09** | Checkout | Multi-step or clean single-page checkout: shipping address selection/entry (Indian pin code, state dropdown), order summary, shipping calculation `[TBD]`, real Indian payment gateway checkout (UPI/Cards/NetBanking/Wallets), order confirmation screen & email. |
| **FR-10** | Account Dashboard | Manage profile details, saved Indian shipping addresses (default address), wishlist access, and recent orders overview. |
| **FR-11** | Order History & Tracking | List past orders with status badges, view itemized order detail & invoice summary, view shipment carrier name, tracking number, and status timeline. Public `/track-order` lookup by Order ID + email/phone. |
| **FR-12** | Contact & Support | Contact form (name, email, phone, subject, message) stored in Admin + email alert; display business contact details, working hours, WhatsApp link `[TBD]`, and FAQ section. |
| **FR-13** | Custom Gift Hamper Enquiry | Dedicated landing & enquiry form capturing occasion, event date, estimated quantity, budget range `[TBD]`, preferred items/theme, customisation notes, and contact details; generates confirmation reference and Admin ticket. |
| **FR-14** | Admin Dashboard | Role-protected overview showing KPIs (total orders, revenue, pending orders, low-stock alerts, new custom hamper enquiries) and quick action links. |
| **FR-15** | Product & Inventory Mgmt | Full CRUD for products, variants, categories, images, featured flags, active/draft status, SKU, and real-time stock adjustments with low-stock indicators. |
| **FR-16** | Order Management | View/filter/search all orders, inspect payment & shipping details, update order status (`Pending` → `Confirmed` → `Packed` → `Shipped` → `Delivered` / `Cancelled`), add courier & tracking link, and view custom hamper enquiries. |

---

## 3. Customer & Admin Workflows

### 3.1 Core Customer Purchase Flow
1. **Discover:** Customer lands on Homepage, Category page, or arrives via Instagram link to a PDP.
2. **Evaluate:** Inspects high-res photos, specifications, variant options, and shipping/return info.
3. **Select:** Adds item(s) to Cart (or saves to Wishlist for later).
4. **Review Cart:** Adjusts quantities, verifies stock availability, optionally adds a gift note `[TBD]`.
5. **Checkout:** Signs in (or continues as guest if approved), enters/selects Indian delivery address, reviews final payable amount.
6. **Pay:** Completes payment via Razorpay Checkout (UPI / Card / NetBanking / Wallet) — verified server-side via webhook & signature check.
7. **Track:** Receives order confirmation page & email; tracks fulfilment progress via Account Dashboard or `/track-order`.

### 3.2 Custom Gift Hamper Enquiry Flow
1. Customer navigates to **Custom Hampers** from main navigation or Homepage banner.
2. Reviews showcase of gifting occasions (weddings, birthdays, festive, corporate) and how customisation works.
3. Submits the **Custom Hamper Enquiry Form** (occasion, quantity, target date, budget range, message, phone/WhatsApp, email).
4. System validates input, persists enquiry in database with a unique Reference ID, shows confirmation, and notifies Admin.
5. Admin reviews enquiry in Admin Portal, marks status (`New` → `Contacted` → `Quoted` → `Confirmed` / `Closed`), and coordinates offline/via WhatsApp/email.

### 3.3 Admin Catalogue & Order Fulfilment Workflow
1. **Catalogue Setup:** Admin creates categories → adds products with images, variants, SKU, price, and initial stock → publishes product (`ACTIVE`).
2. **Order Receipt:** Paid order appears in Admin Orders queue with `CONFIRMED` status (inventory automatically decremented upon payment confirmation).
3. **Fulfilment:** Admin packs order → updates status to `PACKED` → dispatches via courier → enters Courier Name + Tracking Number + Tracking URL → marks `SHIPPED` (triggers customer email notification).
4. **Completion:** Marks `DELIVERED` once confirmed. Handles cancellations/refunds with clear audit status.

---

## 4. Non-Functional Requirements (NFRs)

- **Performance:** Mobile-first optimization; target Lighthouse Performance ≥ 90, LCP < 2.5s, CLS < 0.1. Automatic WebP/AVIF image optimization and lazy loading.
- **Responsiveness:** Seamless experience across mobile (`360px–430px`), tablet (`768px–1024px`), and desktop (`1280px+`). Touch-friendly tap targets (≥ 44px).
- **Security:** HTTPS enforced, password hashing (`bcrypt`/`argon2`), HTTP-only secure cookies, CSRF protection, strict Zod input validation, RBAC for `/admin`, server-side payment signature verification, no raw card data stored on our servers.
- **Privacy (India DPDP Act Readiness):** Clear consent notice on forms, minimal data collection, secure storage of customer addresses/contacts.
- **SEO:** Server-Side Rendering (SSR) / Static Generation (ISR) for Homepage, Categories, and PDPs; dynamic meta tags, Open Graph tags (for rich Instagram/WhatsApp link previews), XML sitemap, `robots.txt`, and JSON-LD `Product` schema.
- **Accessibility:** Semantic HTML, keyboard-navigable menus/modals, WCAG 2.1 AA contrast ratios (especially for gold accents on cream backgrounds).

---

## 5. Premium UI/UX Design System Recommendation

To achieve an authentic **luxury jewellery boutique** aesthetic (and avoid generic, cluttered e-commerce templates):

### 5.1 Color Palette

| Role | Token Name | Hex Code | Usage |
| :--- | :--- | :--- | :--- |
| **Primary Background** | `ivory-canvas` | `#FAF7F2` | Main page canvas — warm, soft, editorial |
| **Secondary Surface** | `cream-mist` | `#F3ECE1` | Cards, announcement bar, alternating sections |
| **Pure Surface** | `porcelain-white` | `#FFFFFF` | Product photo containers, modal backgrounds, inputs |
| **Primary Accent** | `champagne-gold` | `#C5A46D` | Primary highlights, subtle borders, active states, icons |
| **Primary Accent Dark** | `burnished-gold` | `#A6844B` | Hover states, accessible gold text accents |
| **Secondary Accent** | `muted-rose-gold` | `#C99A8E` | Soft gifting accents, badges, delicate dividers |
| **Primary Ink** | `deep-espresso` | `#231F1D` | Headings and primary body copy (softer & richer than pure black) |
| **Secondary Ink** | `warm-taupe` | `#6B625B` | Descriptions, metadata, captions |
| **Border / Hairline** | `sand-hairline` | `#E6DDD0` | Subtle 1px dividers and card outlines |
| **Semantic Success** | `sage-success` | `#3D6B52` | In-stock, order delivered, confirmations |
| **Semantic Error** | `terracotta-alert` | `#A6443A` | Validation errors, out-of-stock warnings |

> [!TIP]
> Never place light champagne gold text directly on `#FAF7F2` ivory for body copy; reserve gold for borders, icons, buttons with dark ink, or use `burnished-gold` / `deep-espresso` for readable text to maintain WCAG AA contrast.

### 5.2 Typography
- **Display / Headings (Editorial Serif):** `Cormorant Garamond` or `Playfair Display` — refined luxury character for hero headlines, section titles, and product titles.
- **Body / UI / Pricing (Clean Humanist Sans):** `Plus Jakarta Sans` or `DM Sans` — crisp legibility for INR pricing (`₹`), specifications, navigation, and checkout forms.
- **Type Scale:** Generous line-height (`1.5–1.7` for body), subtle uppercase letter-spacing (`0.12em–0.18em`) for micro-labels like category eyebrows and badges.

### 5.3 Product Card Anatomy (Uncluttered Boutique Style)
- **Aspect Ratio:** Consistent `4:5` portrait photography frame (ideal for jewellery & hampers) with subtle hover zoom (`scale(1.03)`) and secondary lifestyle image crossfade.
- **Top Overlay:** Minimalist corner badge (`New`, `Anti-Tarnish`, `Bestseller`, or `Sold Out`) + subtle wishlist heart icon.
- **Below Image:** Clean left- or center-aligned Product Title (max 2 lines), subtle category/finish subtitle, and crisp INR price. Avoid cluttered star walls, garish discount stickers, or noisy countdown timers.

### 5.4 Motion & Interaction Guidelines
- Subtle, tactile transitions (`200ms–350ms` cubic-bezier ease-out).
- Gentle fade-up on section reveal, smooth slide-over Cart & Filter drawers, refined underline hover transitions on nav links.
- Respect `prefers-reduced-motion`.

---

## 6. Business-Owner Confirmation Matrix

| Area | Open Question | Impacted Modules |
| :--- | :--- | :--- |
| Guest Checkout | Allow checkout without creating an account, or require login? | FR-08, FR-09 |
| Cash on Delivery | Enable COD at launch? Any extra fee or order limit? | FR-09, FR-16 |
| Tax & Invoicing | Prices inclusive of GST? Need downloadable GST tax invoice PDF? | FR-09, FR-11, FR-16 |
| Shipping Rules | Flat rate, free-shipping threshold, or pin-code serviceability check? | FR-06, FR-09 |
| Gift Wrap / Notes | Offer complimentary or paid gift wrapping & custom message cards? | FR-06, FR-09 |
| Product Reviews | Include customer reviews/ratings in MVP or defer to Phase 2? | FR-04, FR-14 |
