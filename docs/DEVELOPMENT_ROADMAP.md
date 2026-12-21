# Phased Development Roadmap

> **Status:** Draft v1.0 — Pending Business Owner Approval  
> **Approach:** Design-first, milestone-driven delivery with clear approval gates between phases.

---

## 1. Delivery Strategy

Rather than building everything blindly in one big bang, the project is structured into **8 focused phases**. Each phase produces a verifiable deliverable so the business owner can review aesthetics, user flows, and business logic early—before complex checkout or admin integrations are locked in.

---

## 2. Phase-by-Phase Roadmap

### Phase 0: Discovery, Branding & Policy Sign-Off *(Current Gate)*
- **Objective:** Finalize all missing business decisions so UI and backend logic reflect real commercial rules.
- **Deliverables:**
  - Signed-off documentation (`docs/`).
  - Confirmed brand name, logo assets, and domain.
  - Confirmed shipping rates, return policy, GST/tax display rules, COD decision, and custom hamper form fields.
  - Sample real product data (5–10 products with real photos, descriptions, and specs) for realistic UI testing.
- **Exit Gate:** Business owner approves architecture, design system, and roadmap.

---

### Phase 1: Design System & High-Fidelity Storefront UI
- **Objective:** Establish the luxury jewellery boutique visual identity before wiring backend complexity.
- **Scope:**
  - Initialize Next.js + TypeScript + Tailwind CSS project with custom design tokens (ivory/cream palette, champagne & muted rose gold accents, serif/sans typography scale).
  - Build reusable UI component library (buttons, luxury product cards, drawers, modals, accordions, badges, form inputs).
  - Implement responsive layouts for Homepage, Category/Catalogue Grid, Product Detail Page (PDP), Cart Drawer, and Custom Gift Hampers page using clean placeholder/sample data.
- **Exit Gate:** Business owner reviews and approves visual aesthetic, typography, and mobile responsiveness.

---

### Phase 2: Database, Authentication & Core Backend Foundation
- **Objective:** Establish persistent data storage, security, and user accounts.
- **Scope:**
  - Configure PostgreSQL + Prisma ORM with full schema (`User`, `Address`, `Category`, `Collection`, `Product`, `ProductVariant`, `ProductImage` [including `storageKey`, `altText`, `sortOrder`, `isPrimary`], `Cart`, `Wishlist`, `Order`, `Payment`, `Shipment`, `InventoryLog`, `Enquiries`, `Banner` [including `storageKey` & placement slots], plus `Session` and `PasswordResetToken`).
  - Implement Customer Registration, Login, Logout, Password Reset token workflow, and Role-Based Access Control (`CUSTOMER` vs `ADMIN`).
  - *(Note: Dynamic image upload UI/APIs are intentionally deferred to Phase 6; Phase 2 prepares the schema metadata cleanly without altering the Phase 1 storefront.)*
- **Exit Gate:** Database migrations run cleanly; auth flows, RBAC, and automated tests verified.

---

### Phase 3: Storefront Discovery, Catalogue, Search, Cart & Wishlist
- **Objective:** Connect the approved UI to live PostgreSQL data.
- **Scope:**
  - Dynamic Homepage (Admin-managed banners, featured categories, bestsellers).
  - Full `/shop` catalogue and `/collections/[slug]` category pages with server-side pagination, sorting, and multi-facet filtering.
  - Dynamic `/products/[slug]` PDP with variant switching, live stock indicators, specifications, and related products.
  - Instant search overlay & `/search` results page.
  - Persistent Shopping Cart (guest + logged-in merge) and Wishlist with stock validation.
- **Exit Gate:** End-to-end browsing, filtering, searching, cart, and wishlist work reliably on mobile & desktop.

---

### Phase 4: Checkout, Indian Payment Integration & Order Tracking
- **Objective:** Enable real, secure online transactions across India.
- **Scope:**
  - Checkout flow with Indian address validation (6-digit pin code, state selector, saved addresses).
  - Real Indian Payment Gateway integration (**Razorpay** Sandbox → Live) supporting UPI, Cards, NetBanking, Wallets.
  - Server-side payment signature verification + webhook handler + atomic inventory deduction.
  - Order Confirmation page & automated confirmation email.
  - Customer Account Dashboard (`/account`), Order History, and public `/track-order` status timeline.
- **Exit Gate:** End-to-end sandbox UPI/card checkout succeeds, failed payments roll back cleanly without corrupting stock, and order tracking displays accurate states.

---

### Phase 5: Custom Gift Hamper Enquiry & Customer Support
- **Objective:** Enable high-value gifting leads and build customer trust.
- **Scope:**
  - `/custom-hampers` editorial showcase + validated enquiry form with unique reference ID and Admin email alert.
  - `/contact` support form, `/about` brand story, `/faq`, and legal/policy pages (`/policies/*`).
- **Exit Gate:** Enquiries persist in DB, trigger admin notifications, and display confirmation to customers.

---

### Phase 6: Admin Dashboard, Dynamic Image, Inventory & Order Management
- **Objective:** Give the business owner full self-service operational and visual control without editing code.
- **Scope:**
  - Protected `/admin` dashboard with KPIs (revenue, orders, pending fulfilment, low-stock alerts, new custom hamper enquiries).
  - **Dynamic Image Management (Cloudflare R2 / Cloudinary — see `docs/IMAGE_MANAGEMENT.md`):**
    - Admin-only validated image upload & safe deletion APIs (file type, magic-byte content, and size checks; zero local filesystem dependency; reference-integrity checks preventing orphaned or dangling URLs).
    - **Product Image Gallery Manager:** Multi-image upload, replace, delete with confirmation, set primary/thumbnail, drag/arrow gallery reordering, and pre-save preview.
    - **Website Media Manager:** Upload, replace, reorder, preview-before-publish, and delete homepage hero banners, category thumbnails, featured collection cards, and gifting spotlight images.
  - Product & Variant CRUD, category/collection management, and real-time inventory updates with `InventoryLog`.
  - Order Management queue: inspect orders, update fulfilment statuses (`Confirmed` → `Packed` → `Shipped` → `Delivered` / `Cancelled`), add courier & tracking links (triggering customer dispatch emails).
  - Custom Hamper & Contact Enquiry pipeline management.
- **Exit Gate:** Non-technical store owner can independently upload/reorder/replace product and website images, add a product, adjust stock, process an order, and update a custom hamper lead with zero broken storefront references.

---

### Phase 7: QA, Performance, Security Audit & Commercial Launch
- **Objective:** Harden the platform for real pan-India traffic and payments.
- **Scope:**
  - Cross-device QA (iOS Safari, Android Chrome, Desktop) and edge-case testing.
  - Performance optimization (Core Web Vitals, image sizing, caching/ISR headers).
  - SEO verification (dynamic `sitemap.xml`, `robots.txt`, Open Graph previews for WhatsApp/Instagram, JSON-LD `Product` schema).
  - Security checklist (RBAC, rate limits, webhook secret verification, HTTPS, env secrets).
  - Switch Razorpay to Live mode after KYC approval, connect custom domain, run a live ₹1–₹10 smoke test order & refund, and launch.

---

### Phase 8: Post-Launch Enhancements *(Optional Future Iterations)*
- Coupon / discount code engine & festive sale banners
- Automated courier integration (e.g., Shiprocket / Delhivery API for automatic AWB & live webhook tracking)
- Customer product reviews & photo testimonials
- Automated GST tax invoice PDF generation
- WhatsApp Business API order status notifications
- Instagram / Facebook / Marketplace catalogue feed sync

---

## 3. Dependencies & Risk Register

| Risk / Dependency | Impact | Mitigation |
| :--- | :--- | :--- |
| **Payment Gateway KYC Approval** | Blocks live checkout launch (Razorpay/Cashfree KYC typically requires business PAN, bank account, website policies, and GST/entity docs). | Start gateway onboarding early (during Phase 3–4) once domain & policy pages are ready. |
| **Product Photography Quality** | A luxury jewellery boutique relies heavily on crisp, consistent lighting and `4:5` aspect-ratio photography. | Define a simple photography guideline early and use consistent framing across all SKUs. |
| **Undefined Shipping & Return Policies** | Blocks checkout shipping calculation and payment gateway compliance review. | Finalize policies in Phase 0 before Phase 4 checkout build. |
| **Inventory Discrepancies Across Social + Web** | Risk of overselling if Instagram/WhatsApp orders aren't deducted from website stock. | Use the Admin Portal as the single source of truth for inventory adjustments, even for manual social orders. |
