# Technical Architecture & System Design

> **Status:** Draft v1.0 — Pending Business Owner Approval  
> **Architectural Style:** Modular Full-Stack Monolith (Next.js App Router + PostgreSQL + Prisma ORM)

---

## 1. Technology Stack Evaluation

The proposed technology stack is **strongly recommended** for a commercial Indian jewellery & gifting e-commerce platform. Below is the architectural evaluation:

| Layer | Proposed Tech | Verdict | Architectural Rationale |
| :--- | :--- | :--- | :--- |
| **Framework** | **Next.js (App Router)** | **Approved** | Industry-standard for e-commerce: Server Components & ISR deliver instant page loads and strong SEO for product/category pages, while Route Handlers & Server Actions power backend APIs without managing a separate server codebase. |
| **UI Library** | **React 19** | **Approved** | Mature component ecosystem, seamless Server/Client component split (keep heavy interactivity in Cart/Filter drawers, render PDPs/Listings on server). |
| **Language** | **TypeScript (Strict)** | **Approved** | End-to-end type safety from Prisma database models through API payloads to React UI components—dramatically reduces checkout, pricing, and inventory bugs. |
| **Styling** | **Tailwind CSS** | **Approved** | Ideal for implementing a bespoke luxury design system (custom ivory, champagne gold, rose gold tokens and editorial typography) with tiny production CSS bundles and zero generic template bloat. |
| **Runtime** | **Node.js (LTS)** | **Approved** | Unified JavaScript/TypeScript runtime across frontend and backend; first-class SDK support for Indian payment gateways (Razorpay, Cashfree) and Prisma. |
| **Database** | **PostgreSQL** | **Approved** | ACID-compliant relational database—essential for transactional integrity in e-commerce (atomic stock deduction during checkout, orders, payments, and relational variants). Supports full-text search (`tsvector`) and `JSONB` for flexible product specifications without needing a separate search engine at launch. |
| **ORM** | **Prisma ORM** | **Approved** | Schema-first migrations, strongly typed queries, clean transaction support (`prisma.$transaction`), and readable schema files for long-term maintainability. |

### Supporting Lean Libraries (Zero Unnecessary Paid Services)
- **Validation:** `Zod` (shared client + server schema validation)
- **Authentication:** `Auth.js (NextAuth v5)` or lean custom JWT/Session auth with `bcryptjs` + HTTP-only cookies (zero third-party auth fees)
- **UI Primitives:** `Radix UI` (accessible headless drawers, modals, accordions, dropdowns styled with our bespoke Tailwind tokens)
- **Icons & Motion:** `Lucide React` (thin-stroke icons) + `Framer Motion` (subtle boutique animations)

---

## 2. System Architecture Overview

```mermaid
flowchart LR
    subgraph Client["Customer & Admin Browsers (Mobile / Desktop)"]
        StoreUI["Storefront UI (SSR / ISR / Client Components)"]
        AdminUI["Admin Portal (/admin — RBAC Protected)"]
    end

    subgraph App["Next.js Full-Stack Application (Node.js)"]
        Pages["App Router Pages & Server Components"]
        API["Route Handlers & Server Actions (/api/*)"]
        Auth["Auth & RBAC Middleware"]
        Services["Domain Services: Catalogue, Cart, Orders, Inventory, Enquiries"]
    end

    subgraph Data["Data & Media Layer"]
        PG[("PostgreSQL Database (via Prisma ORM)")]
        Storage["Object Storage + CDN (Cloudflare R2 / Cloudinary)"]
    end

    subgraph External["External Integrations"]
        PGW["Indian Payment Gateway (Razorpay — UPI/Cards/NetBanking)"]
        Email["Transactional Email (Resend / Brevo)"]
    end

    StoreUI --> Pages
    StoreUI --> API
    AdminUI --> Auth --> API
    Pages --> Services
    API --> Services
    Services --> PG
    Services --> Storage
    Services --> PGW
    PGW -- "Signed Webhooks" --> API
    Services --> Email
```

### Key Architectural Principles
1. **Modular Monolith:** Single deployable Next.js codebase organized into clean domain modules (`src/modules/catalog`, `src/modules/cart`, `src/modules/orders`, `src/modules/payments`, `src/modules/enquiries`, `src/modules/admin`). Simple to operate now, easy to extract later if traffic scales dramatically.
2. **Server-Side Source of Truth:** Product prices, stock availability, and order totals are **always recalculated and verified on the server**—never trusted from client-side cart payloads.
3. **Atomic Inventory Control:** Order confirmation and stock deduction happen inside PostgreSQL transactions to prevent overselling during festive/sale spikes.
4. **All Currency in Paise (Integer):** Monetary amounts are stored as integers in paise (`INR * 100`) to eliminate floating-point rounding errors.

---

## 3. Proposed Database Entities

```mermaid
erDiagram
    USER ||--o{ ADDRESS : has
    USER ||--o{ ORDER : places
    USER ||--o| CART : owns
    USER ||--o{ WISHLIST_ITEM : saves

    CATEGORY ||--o{ CATEGORY : parent_of
    CATEGORY ||--o{ PRODUCT : categorizes
    PRODUCT ||--o{ PRODUCT_VARIANT : has
    PRODUCT ||--o{ PRODUCT_IMAGE : has
    PRODUCT }o--o{ COLLECTION : featured_in

    CART ||--o{ CART_ITEM : contains
    PRODUCT_VARIANT ||--o{ CART_ITEM : referenced_by
    PRODUCT ||--o{ WISHLIST_ITEM : referenced_by

    ORDER ||--o{ ORDER_ITEM : contains
    ORDER ||--o{ PAYMENT : paid_via
    ORDER ||--o| SHIPMENT : fulfilled_by
    PRODUCT_VARIANT ||--o{ ORDER_ITEM : snapshot_of
    PRODUCT_VARIANT ||--o{ INVENTORY_LOG : tracks
```

### Core Entity Definitions

| Entity | Key Fields & Purpose |
| :--- | :--- |
| **`User`** | `id`, `name`, `email` (unique), `phone`, `passwordHash`, `role` (`CUSTOMER` \| `ADMIN`), `emailVerifiedAt`, `createdAt`, `updatedAt`. |
| **`Address`** | `id`, `userId`, `fullName`, `phone`, `line1`, `line2`, `landmark`, `city`, `state`, `pincode` (6-digit India), `isDefault`. |
| **`Category`** | `id`, `name`, `slug` (unique), `description`, `imageUrl`, `imageStorageKey` (nullable), `parentId` (self-relation for Tier 1/Tier 2), `sortOrder`, `isActive`. |
| **`Collection`** | `id`, `name`, `slug` (unique), `type` (`OCCASION` \| `MERCHANDISING`), `description`, `bannerUrl`, `bannerStorageKey` (nullable), `isActive`. Supports many-to-many with `Product`. |
| **`Product`** | `id`, `title`, `slug` (unique), `shortDescription`, `description`, `categoryId`, `status` (`DRAFT` \| `ACTIVE` \| `ARCHIVED`), `isFeatured`, `isAntiTarnish` (boolean/attribute), `specifications` (`JSONB` — owner-defined key-value pairs), `careInstructions`, `metaTitle`, `metaDescription`, `createdAt`, `updatedAt`. |
| **`ProductVariant`** | `id`, `productId`, `sku` (unique), `name` (e.g., Default / Finish / Size), `attributes` (`JSONB`), `priceInPaise` (int), `compareAtPriceInPaise` (nullable int), `stockQty` (int), `lowStockThreshold` (int), `isDefault`, `isActive`. *(Every product has at least 1 default variant so inventory & SKU logic is uniform.)* |
| **`ProductImage`** | `id`, `productId`, `variantId` (nullable), `url`, `storageKey` (cloud object key for safe deletion), `altText`, `sortOrder`, `isPrimary`, `mimeType`, `fileSizeBytes`. *(See `docs/IMAGE_MANAGEMENT.md` for full upload, validation, and safe-deletion rules.)* |
| **`Cart` & `CartItem`** | `Cart`: `id`, `userId` (nullable), `sessionToken` (unique for guests), `giftNote`, `updatedAt`. `CartItem`: `id`, `cartId`, `variantId`, `quantity`. |
| **`WishlistItem`** | `id`, `userId`, `productId`, `createdAt` (unique composite on `userId + productId`). |
| **`Order`** | `id`, `orderNumber` (human-readable e.g. `ORD-2026-0001`), `userId` (nullable if guest checkout approved), `customerEmail`, `customerPhone`, `shippingAddressSnapshot` (`JSONB`), `subtotalInPaise`, `shippingInPaise`, `taxInPaise` `[TBD]`, `totalInPaise`, `giftNote`, `status` (`PENDING_PAYMENT` \| `CONFIRMED` \| `PACKED` \| `SHIPPED` \| `DELIVERED` \| `CANCELLED`), `paymentStatus` (`PENDING` \| `PAID` \| `FAILED` \| `REFUNDED`), `adminNotes`, `createdAt`, `updatedAt`. |
| **`OrderItem`** | `id`, `orderId`, `productId`, `variantId`, `titleSnapshot`, `variantSnapshot`, `skuSnapshot`, `unitPriceInPaise`, `quantity`, `lineTotalInPaise`. *(Snapshots ensure historical orders stay accurate even if prices/titles change later.)* |
| **`Payment`** | `id`, `orderId`, `provider` (`RAZORPAY` etc.), `providerOrderId`, `providerPaymentId`, `amountInPaise`, `currency` (`INR`), `method` (UPI/Card/NetBanking), `status`, `rawWebhookPayload` (`JSONB`), `createdAt`. |
| **`Shipment`** | `id`, `orderId`, `courierName`, `trackingNumber`, `trackingUrl`, `shippedAt`, `deliveredAt`, `statusNotes`. |
| **`InventoryLog`** | `id`, `variantId`, `changeQty` (+/-), `reason` (`ORDER_CONFIRMED` \| `ORDER_CANCELLED` \| `ADMIN_ADJUSTMENT`), `referenceId`, `createdBy`, `createdAt`. |
| **`CustomHamperEnquiry`** | `id`, `referenceCode`, `customerName`, `email`, `phone`, `occasion`, `estimatedQuantity`, `targetDate`, `budgetRange`, `preferencesNotes`, `status` (`NEW` \| `CONTACTED` \| `QUOTED` \| `CONFIRMED` \| `CLOSED`), `adminNotes`, `createdAt`, `updatedAt`. |
| **`ContactEnquiry`** | `id`, `name`, `email`, `phone`, `subject`, `message`, `status` (`NEW` \| `RESOLVED`), `createdAt`. |
| **`Banner`** | `id`, `placement` (`HERO` \| `FEATURED_EDIT` \| `GIFTING_SPOTLIGHT` \| `PROMO_STRIP` \| `CUSTOM_HAMPER`), `title`, `subtitle`, `ctaText`, `ctaLink`, `desktopImageUrl`, `desktopStorageKey`, `mobileImageUrl`, `mobileStorageKey`, `altText`, `sortOrder`, `isActive`. |

---

## 4. Payment Gateway Recommendation (India)

### Primary Recommendation: **Razorpay**
- **Why Razorpay:** Best-in-class developer experience with Node.js/Next.js, highest UPI conversion rates in India (UPI Intent, QR, Collect), plus Credit/Debit Cards (Visa, Mastercard, RuPay), NetBanking, and Wallets.
- **Pricing Model:** **₹0 setup fee and ₹0 monthly fixed fee**—pay-as-you-go standard transaction fee (~2% + GST on domestic cards/netbanking; check current RBI/NPCI UPI fee policy at onboarding).
- **Security & Reliability:** Uses Razorpay Standard Checkout modal (minimizes PCI-DSS scope since card/UPI details never touch our server). Every payment is verified server-side via HMAC SHA-256 signature verification **and** asynchronous signed webhooks (`payment.captured`, `payment.failed`) so dropped browser tabs never lose paid orders.

### Strong Alternatives (If Preferred by Business Owner)
- **Cashfree Payments:** Competitive transaction rates, strong UPI & settlement speed, clean Node.js SDK.
- **PhonePe Payment Gateway:** Strong brand trust for UPI-heavy Indian audiences.

> [!IMPORTANT]
> **No Fake Payment Bypass:** During development, we will use the gateway's official **Test / Sandbox Mode** with test credentials. Production checkout will only mark orders `CONFIRMED` after genuine cryptographic signature/webhook verification. Cash on Delivery (COD) will only be enabled if explicitly approved by the business owner.
>
> **Phase 4 Durable Outbox Requirement (`REFUND_REQUIRED`):** When a verified payment succeeds (`PAID`) but inventory cannot be reserved inside the atomic transaction, the order transitions to `REFUND_REQUIRED` and a durable **transactional outbox** record (e.g., `OutboxEvent` table written inside the same PostgreSQL transaction) must enqueue the Admin alert and refund workflow so no alert or refund job is ever lost if the application crashes after commit.

---

## 5. Hosting & Infrastructure Recommendations (Cost-Conscious)

Designed to avoid unnecessary paid services while keeping performance fast across India (Mumbai `bom1` / `ap-south-1` region):

| Component | Recommended Option (Launch / MVP) | Alternative Option | Cost Profile |
| :--- | :--- | :--- | :--- |
| **App Hosting** | **Vercel** (Mumbai edge / serverless) or **Railway** (Singapore/India) | **Hetzner / DigitalOcean / Hostinger VPS** with Coolify or Docker (single predictable low monthly bill) | Free / Hobby tier for staging; ~$5–$20/mo production depending on traffic |
| **PostgreSQL DB** | **Neon** or **Supabase** (Managed Postgres in AWS `ap-south-1` Mumbai) | PostgreSQL container on same VPS (with automated daily backups) | Generous free tier for dev/initial launch; scales cleanly as orders grow |
| **Product Media & CDN** | **Cloudflare R2** (zero egress fees) + Next.js Image Optimization | **Cloudinary** (generous free tier with automatic WebP/AVIF resizing) | ₹0 at initial scale; pennies per GB as catalogue expands |
| **Transactional Email** | **Resend** or **Brevo** (Order confirmations, dispatch alerts, password resets, admin enquiry alerts) | Zoho Mail / Business SMTP | Free tier covers up to 3,000 emails/month (Resend) or 300/day (Brevo) |

### Recommended Starting Stack for Minimum Overhead
- **Next.js App on Vercel** (or **Railway**) + **Managed PostgreSQL on Neon (Mumbai region)** + **Cloudflare R2** (or **Cloudinary**) for product images + **Resend** for transactional emails + **Razorpay** for payments.
- **Total Fixed Infrastructure Cost at Launch:** Near **₹0 to ~₹1,500–₹2,500/month**, with zero unnecessary SaaS lock-in.

---

## 6. Security, Privacy & Scalability Readiness

- **Authentication & RBAC:** Passwords hashed with `bcryptjs` (cost ≥ 12); sessions stored in `HttpOnly`, `Secure`, `SameSite=Lax` cookies. All `/admin` routes and `/api/admin/*` endpoints enforce server-side `ADMIN` role verification.
- **Input & Abuse Protection:** Zod schema validation on every API route; Prisma parameterized queries (prevents SQL injection); rate limiting on login, contact, and custom hamper enquiry endpoints to block spam/bots.
- **Future Multi-Channel Readiness:** Because inventory is tracked at the `ProductVariant` (`sku`) level with an `InventoryLog` table, future integrations (Instagram Catalog XML feed, WhatsApp Business Catalog, Shiprocket courier API, or marketplace inventory sync) can be added as clean modules without redesigning the database.
