# Product Requirements Document (PRD)

> **Product:** Premium Jewellery & Gifting E-Commerce Website (`[Brand Name — TBD]`)  
> **Version:** 1.0 (Architecture & Planning Phase)  
> **Target Audience:** Customers across India + Internal Store Administrators

---

## 1. Product Vision

Create a serene, trustworthy, mobile-first online jewellery and gifting boutique where Indian shoppers can effortlessly discover anti-tarnish fashion jewellery and curated gifts, complete secure online purchases, track deliveries, and request bespoke gift hampers—backed by a streamlined admin portal for catalogue, inventory, and order operations.

---

## 2. User Personas

1. **Aanya (Everyday & Occasion Jewellery Shopper — Mobile-First):** Discovers pieces via Instagram; values clear close-up photography, anti-tarnish assurance, easy mobile browsing, and fast UPI checkout.
2. **Rohan (Special Occasion Gift Buyer):** Shopping for a birthday, anniversary, or festival; looks for curated gift hampers, gift-ready presentation, clear delivery timelines, and effortless navigation by occasion.
3. **Meera (Wedding / Event Return-Gift Planner):** Needs 50–300+ coordinated return gifts or customised hampers; wants inspiration, an easy custom enquiry form, and responsive communication.
4. **Store Admin (Business Owner / Operations Staff):** Needs a clean, non-technical dashboard to upload products, manage stock levels, process paid orders, enter tracking numbers, and respond to custom hamper leads.

---

## 3. Detailed Module Specifications

### Module 1: Homepage (`/`)
- **Objective:** Establish immediate luxury brand credibility and guide visitors into key product categories and gifting services.
- **Key Sections:**
  1. Subtle Announcement Bar (e.g., `[TBD — Free shipping threshold / Festive offer / Pan-India delivery]`).
  2. Full-bleed Editorial Hero Banner with headline, concise subcopy, and primary CTA (`Shop Jewellery`, `Explore Gifting`).
  3. Shop by Category Visual Grid (Necklaces, Rings, Earrings, Bracelets, Jewellery Sets, Gift Hampers, Keychains).
  4. Curated Bestsellers / New Arrivals Carousel (4–8 products).
  5. Feature Spotlight: **Anti-Tarnish Jewellery** & **Quality Promise** (without inventing unverified claims—uses owner-approved copy).
  6. **Custom Gift Hampers & Wedding Return Gifts** Editorial Split Banner linking to `/custom-hampers`.
  7. Shop by Occasion Strip (Weddings, Birthdays, Festive, Everyday Wear).
  8. Brand Trust Bar (Secure Indian Payments, Pan-India Shipping, Curated Packaging, Dedicated Support).
  9. Social / Community Gallery Placeholder (Instagram showcase).
- **Acceptance Criteria:** Above-the-fold hero renders in < 2.5s on 4G mobile; all banners are manageable via Admin.

### Module 2: Product Catalogue (`/shop`)
- **Objective:** Provide a complete, browsable storefront view of all published products.
- **Features:** Responsive product grid (2 columns on mobile, 3–4 columns on desktop), active filter chips, sort dropdown (Featured, Newest, Price: Low to High, Price: High to Low), pagination or clean "Load More" with total item count.
- **Edge Cases:** Empty filter results display a helpful reset button and suggested popular categories.

### Module 3: Product Categories (`/collections/[slug]`)
- **Objective:** Allow focused discovery within a specific jewellery type, gifting type, or occasion.
- **Features:** Category hero/header with editorial description, breadcrumb navigation (`Home / Jewellery / Necklaces`), sub-category quick-pills, and category-scoped filters.

### Module 4: Product Detail Pages (`/products/[slug]`)
- **Objective:** Maximize buyer confidence and conversion through rich visual presentation and clear structured information.
- **Features:**
  - High-resolution image gallery with thumbnail strip, pinch/click zoom, and mobile swipe carousel.
  - Product title, SKU, price in INR (`₹`), tax note `[TBD — Inclusive of all taxes]`, and live stock indicator (`In Stock`, `Only X left`, `Out of Stock`).
  - Variant selector (e.g., Finish / Size / Pack Option — only displayed when product has variants).
  - Primary **Add to Cart** CTA and secondary **Save to Wishlist** icon.
  - Collapsible Accordions: Description, Product Specifications (dynamic key-value fields supplied by owner), Jewellery Care `[TBD]`, Shipping & Returns `[TBD]`.
  - "Need this in bulk or as a custom hamper?" subtle link to `/custom-hampers`.
  - Related Products ("You May Also Like") section.
- **Open Questions:** Confirm whether customer reviews/ratings and pin-code delivery estimator are required in MVP.

### Module 5: Product Search & Filtering
- **Objective:** Help intent-driven shoppers locate specific pieces or gifts in seconds.
- **Features:**
  - Header search trigger opening a clean search overlay/bar with live debounced suggestions (matching product title, category, tags, SKU).
  - Dedicated `/search?q=...` results page.
  - Multi-facet filter drawer (mobile) / sidebar (desktop): Category, Price Range slider/presets, Occasion, Product Attributes (e.g., Anti-Tarnish, Finish — owner-defined), Availability (Hide Out of Stock).

### Module 6: Shopping Cart (Drawer + `/cart`)
- **Objective:** Frictionless cart review and progression to checkout.
- **Features:**
  - Slide-over cart drawer accessible from any page + full `/cart` page.
  - Line items showing thumbnail, title, selected variant, unit price, quantity stepper (`-` / `+`), remove button, and line total.
  - Real-time stock check (prevents adding more than available inventory).
  - Optional Gift Message input field `[TBD — confirm availability]`.
  - Order summary showing Subtotal, Estimated Shipping `[TBD]`, and prominent **Proceed to Checkout** button.
  - Persistence: Local/cookie cart for guests; automatically merged into database cart upon login.

### Module 7: Wishlist (`/wishlist` & `/account/wishlist`)
- **Objective:** Let shoppers curate favourites for gifting or later purchase.
- **Features:** Heart toggle on product cards and PDPs; dedicated wishlist grid; one-click "Move to Cart"; synced across devices for logged-in users and persisted locally for guests.

### Module 8: Customer Registration & Login (`/login`, `/register`, `/forgot-password`)
- **Objective:** Secure, low-friction customer authentication.
- **Features:**
  - Registration with Full Name, Email, Mobile Number (Indian 10-digit validation), and Password.
  - Secure email/password login, "Forgot Password" email reset token flow.
  - Session management via secure HTTP-only cookies.
- **Open Questions:** Confirm whether OTP-based phone login or Google Sign-In is desired for Phase 2, and whether Guest Checkout is permitted at launch.

### Module 9: Checkout (`/checkout`)
- **Objective:** High-trust, distraction-free checkout optimised for Indian shoppers.
- **Features:**
  - Clean layout without distracting header menus.
  - Contact & Shipping Address form with Indian 6-digit Pin Code, City, State dropdown, Landmark (optional), and saved address selector for returning customers.
  - Order Summary review (items, quantities, subtotal, shipping `[TBD]`, total in INR).
  - Payment Step: Integration with Indian Payment Gateway (Razorpay recommended — supporting UPI, Cards, NetBanking, Wallets). **No fake/mock payment bypass in production.**
  - Server-side order creation (`PENDING_PAYMENT`) → Gateway Checkout → Server-side signature & webhook verification → Order confirmed (`CONFIRMED`) → Inventory deducted → Confirmation page & email.
- **Edge Cases:** Payment dropped/failed keeps cart intact and allows clean retry; concurrent stock race condition checked atomically in DB transaction.

### Module 10: Customer Account Dashboard (`/account`)
- **Objective:** Self-service hub for returning customers.
- **Features:** Profile management (name, phone, password change), Saved Addresses book (add/edit/delete/set default), quick view of recent orders, and saved Wishlist.

### Module 11: Order History & Tracking (`/account/orders`, `/track-order`)
- **Objective:** Eliminate "Where is my order?" anxiety.
- **Features:**
  - Authenticated order list with order number, date, total, and status pill.
  - Order Detail view with itemized breakdown, shipping address, payment status, courier name, tracking number, external tracking link, and visual status timeline (`Order Placed` → `Confirmed` → `Packed` → `Shipped` → `Delivered`).
  - Public `/track-order` page allowing lookup via `Order Number + Email/Phone` (useful for guest orders or quick checks).

### Module 12: Contact & Customer Support (`/contact`, `/faq`)
- **Objective:** Build trust and offer clear support channels.
- **Features:** Contact form (stored in Admin DB + email alert), official business email, phone/WhatsApp link `[TBD]`, business hours `[TBD]`, and categorized FAQ accordion (Orders, Shipping, Returns, Jewellery Care, Custom Gifting).

### Module 13: Custom Gift Hamper Enquiry (`/custom-hampers`)
- **Objective:** Capture high-value bespoke hamper and wedding return-gift leads.
- **Features:**
  - Editorial showcase of gifting possibilities (Wedding Return Gifts, Birthday Hampers, Festive Boxes, Bridesmaid Hampers).
  - Structured Enquiry Form:
    - Customer Name, Email, Phone / WhatsApp Number
    - Occasion Type (Wedding Return Gifts, Birthday, Anniversary, Festive, Corporate, Other)
    - Estimated Quantity / Number of Hampers
    - Target Event / Delivery Date
    - Approximate Budget per Hamper / Total Budget `[TBD — confirm bracket options]`
    - Preferred Product Types / Theme / Personalisation Notes
  - Submission confirmation screen with unique Enquiry Reference ID + email notification to Admin.

### Module 14: Admin Dashboard (`/admin`)
- **Objective:** Give the business owner instant operational visibility.
- **Features:** Role-restricted access (`ADMIN` role only); KPI cards (Total Orders, Revenue by period, Pending Fulfilment, Low-Stock SKUs, Unread Custom Hamper Enquiries); recent orders table; recent enquiries list; banner/homepage spotlight management.

### Module 15: Product, Media & Inventory Management (`/admin/products`, `/admin/categories`, `/admin/banners`)
- **Objective:** Full self-service control over the catalogue and all website imagery without developer intervention.
- **Features:**
  - Create/Edit/Archive products (`DRAFT`, `ACTIVE`, `ARCHIVED`).
  - Manage categories & sub-categories (name, slug, category image upload/replace, sort order, visibility).
  - **Product Image Management** (backed by Cloudflare R2 / Cloudinary; see `docs/IMAGE_MANAGEMENT.md`): multi-image upload, replace existing images, delete with confirmation (preventing dangling references), set primary/thumbnail image, reorder product gallery, and pre-save image preview.
  - **Website Image Management:** upload, replace, reorder, preview-before-publishing, and delete homepage hero banners, category thumbnails, featured collection cards, and gifting spotlight images.
  - Manage variants (e.g., size/finish), unique SKU, MRP/selling price `[owner-entered]`, stock quantity, low-stock threshold, and dynamic specification pairs.
  - Quick inline stock update and inventory adjustment log.

### Module 16: Order Management (`/admin/orders`, `/admin/enquiries`)
- **Objective:** Reliable end-to-end order processing and lead tracking.
- **Features:**
  - Filterable/searchable orders table (by status, payment status, date range, order ID, customer).
  - Order detail drawer/page with customer address, line items, payment reference ID, and internal admin notes.
  - Status workflow actions (`CONFIRMED` → `PACKED` → `SHIPPED` → `DELIVERED` / `CANCELLED`), with Courier Name, Tracking Number, and Tracking URL fields.
  - Dedicated **Custom Hamper Enquiries** tab to track lead status (`NEW`, `CONTACTED`, `QUOTED`, `CONFIRMED`, `CLOSED`) and add internal notes.

---

## 4. Key Performance Indicators (KPIs)

- **Storefront Performance:** Mobile Lighthouse score ≥ 90; page load < 2.5s.
- **Conversion Funnel:** Add-to-cart rate, Checkout completion rate, Payment success rate.
- **Gifting Pipeline:** Number of Custom Gift Hamper enquiries submitted per month & enquiry response time.
- **Operational Efficiency:** Time from payment confirmation to dispatch tracking update in Admin.
