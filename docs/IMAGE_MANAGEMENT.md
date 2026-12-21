# Dynamic Image Management Specification — Rani Roop Ornaments

> **Status:** Approved Requirement — Documented Prior to Phase 2  
> **Implementation Target:** Schema metadata prepared in **Phase 2**; Admin Upload & Media Management UI/APIs implemented in **Phase 6** (Admin Dashboard).  
> **Scope Rule:** No upload dashboard is implemented during Phase 1 or Phase 2. All existing storefront functionality and static images remain untouched until Phase 6 cutover.

---

## 1. Current Storefront Image Reference Audit

All storefront images are currently static files served from `public/images/` (25 files total: 11 root assets + 14 extracted assets in `public/images/rr/`), plus favicon copies (`src/app/icon.png`).

### 1.1 Active Storefront References (`src/`)

| Website Area | Component / Data File | Current Reference(s) | Current Mechanism |
| :--- | :--- | :--- | :--- |
| **Brand Logo & Favicon** | `src/components/layout/Header.tsx` (L122, L326), `src/components/layout/Footer.tsx` (L22), `src/components/ui/BrandLogo.tsx` (L30), `src/app/icon.png` | `/images/logo-rani-roop.png` | Hardcoded local path in layout components |
| **Homepage Hero Carousel (4 Slides)** | `src/components/home/HeroCarousel.tsx` (L102, L168, L229, L290) | `/images/rr/img_8.jpg`, `/images/rr/img_3.jpg`, `/images/rr/img_1.jpg`, `/images/rr/img_4.jpg` | Hardcoded JSX `<Image src="..." />` per slide |
| **Shop By Category (6 Polaroid Cards)** | `src/data/catalog.ts` (L52–L57) → consumed by `src/components/home/CategoryGrid.tsx` | `/images/rr/img_11.jpg`, `img_7.jpg`, `img_10.jpg`, `img_0.jpg`, `img_6.jpg`, `img_5.jpg` | Static `CATEGORY_CARDS` array |
| **Collections You'll Love (4 Featured Edits)** | `src/components/home/CollectionsGrid.tsx` (L14, L23, L32, L41) | `/images/rr/img_7.jpg`, `img_2.jpg`, `img_9.jpg`, `img_13.jpg` | Hardcoded `FEATURED_EDITS` array |
| **Product Catalogue (16 Products)** | `src/data/catalog.ts` (L97–L318) → consumed by `ProductCatalog.tsx`, `ProductQuickViewModal.tsx`, `CartDrawer.tsx`, `WishlistDrawer.tsx`, `Header.tsx` search | `rr-01`..`rr-10`: `/images/rr/img_*.jpg`; `rr-11`..`rr-16`: `/images/cat-necklaces.jpg`, `cat-rings.jpg`, `cat-sets.jpg`, `cat-earrings.jpg`, `cat-bracelets.jpg`, `cat-hampers.jpg` | Single `img: string` field per product (no multi-image gallery yet) |
| **Gifting Spotlights (2 Cards)** | `src/components/home/GiftingSpotlights.tsx` (L25, L75) | `/images/rr/img_2.jpg` (Lavender Delight Box), `/images/rr/img_13.jpg` (Wedding Return Gift Hampers) | Hardcoded JSX `<Image src="..." />` |
| **Secondary Preview Routes** | `src/app/custom-hampers/page.tsx` (L37), `src/data/sample-catalog.ts` (L55–L264), unused/secondary Phase 1 components (`HeroSection.tsx`, `AntiTarnishSection.tsx`, `CollectionsCarouselSection.tsx`, `WeddingGiftingSection.tsx`, `TestimonialsSection.tsx`) | `/images/hero-editorial.jpg`, `/images/spotlight-antitarnish.jpg`, `/images/spotlight-wedding.jpg`, `/images/cat-*.jpg` | Static sample data & component props |

### 1.2 Key Limitation Identified by Audit
Currently, updating or adding any product image, hero banner, category card, or promotional spotlight requires editing TypeScript/TSX files and redeploying. Moving image metadata into PostgreSQL and binary assets into persistent cloud object storage removes all developer dependency for visual merchandising.

---

## 2. Functional Requirements (Target: Phase 6 Admin Dashboard)

### 2.1 Product Image Management (`/admin/products/[id]`)
- **Multi-Image Upload:** Upload multiple gallery images per product (with optional variant association via `ProductImage.variantId`).
- **Replace Existing Image:** Swap an existing image file while preserving its gallery slot/order and alt text, automatically cleaning up the replaced cloud object.
- **Delete with Confirmation:** Explicit confirmation modal before deleting an image; warns if the image is currently the primary thumbnail and automatically promotes the next ordered image (or requires selecting a new primary).
- **Set Primary / Thumbnail Image:** One-click toggle (`isPrimary = true`) enforcing **exactly one primary image per product** inside a database transaction.
- **Reorder Product Gallery:** Drag-and-drop or up/down arrow controls updating `sortOrder` (`0, 1, 2, ...`) persisted atomically to PostgreSQL.
- **Pre-Save Preview:** Instant local browser preview (`URL.createObjectURL`) showing how images will appear in `1:1` / `4:5` cards and gallery thumbnails before committing upload/save.

### 2.2 Website Image Management (`/admin/banners`, `/admin/categories`, `/admin/media`)
- **Homepage Hero Banners:** Upload, replace, reorder, toggle active/inactive, and delete hero carousel slides (supporting both `desktopImageUrl` and optional `mobileImageUrl`, plus slide title, subtitle, badge, and CTA link).
- **Category Images:** Upload or replace the thumbnail/Polaroid image for each category (`Category.imageUrl`) and collection (`Collection.bannerUrl`).
- **Promotional & Gifting Section Images:** Manage images for Featured Edits (`CollectionsGrid`), Gifting Spotlights (`Lavender Delight Box`, `Wedding Return Gift Hampers`), and promotional strips using structured `Banner.placement` slots (`HERO`, `FEATURED_EDIT`, `GIFTING_SPOTLIGHT`, `PROMO_STRIP`, `CUSTOM_HAMPER`).
- **Preview Before Publishing:** Live draft preview panel showing the banner/category/spotlight layout before toggling `isActive = true` / publishing to the live storefront.

---

## 3. Technical & Security Architecture

### 3.1 Persistent Cloud Storage (Zero Local Filesystem Dependency)
- Permanent uploads **must never** be stored on the deployed application server's local filesystem (serverless/container filesystems are ephemeral and lose files on redeploy or scale-out).
- **Approved Storage Providers (Choose One Before Phase 6):**
  - **Cloudflare R2 (Recommended):** S3-compatible object storage, **₹0 egress fees**, custom CDN domain, generous free tier (10 GB storage).
  - **Cloudinary:** Generous free tier with automatic format/quality optimization and responsive transformations.
- **Next.js Integration:** Whitelist the chosen storage CDN hostname in `next.config.ts` (`images.remotePatterns`) so `next/image` continues to serve optimized AVIF/WebP images.

### 3.2 PostgreSQL Metadata Model
Prepared in **Phase 2** schema (`prisma/schema.prisma`) so no breaking migrations are needed in Phase 6:
- **`ProductImage`:** `id`, `productId`, `variantId` (nullable), `url`, `storageKey` (unique cloud object key/publicId), `altText`, `sortOrder`, `isPrimary`, `mimeType`, `fileSizeBytes`, `createdAt`, `updatedAt`.
- **`Category`:** `imageUrl`, `imageStorageKey` (nullable), `imageAlt`.
- **`Collection`:** `bannerUrl`, `bannerStorageKey` (nullable), `bannerAlt`.
- **`Banner`:** `id`, `placement` (`HERO` | `FEATURED_EDIT` | `GIFTING_SPOTLIGHT` | `PROMO_STRIP` | `CUSTOM_HAMPER`), `title`, `subtitle`, `badgeText`, `ctaText`, `ctaLink`, `desktopImageUrl`, `desktopStorageKey`, `mobileImageUrl`, `mobileStorageKey`, `altText`, `sortOrder`, `isActive`, `createdAt`, `updatedAt`.

### 3.3 Admin-Only Upload & Deletion Security
- **Strict RBAC:** Every media endpoint (`/api/admin/media/upload`, `/api/admin/media/[id]`, `/api/admin/products/[id]/images`, `/api/admin/banners/*`) enforces server-side `requireAdmin()` session verification. Customers and unauthenticated callers receive `401`/`403`.
- **Upload Validation (Server-Side):**
  - Allowed MIME types: `image/jpeg`, `image/png`, `image/webp`, `image/avif` only (block SVG, HTML, executables, scripts).
  - Magic-byte file signature verification on the uploaded buffer (never trust file extensions or client `Content-Type` headers alone).
  - Max file size: **5 MB** per image (configurable via env).
  - Generated unpredictable storage keys (e.g., `products/{productId}/{uuid}.{ext}` or `banners/{placement}/{uuid}.{ext}`) — never use raw user filenames as paths.
- **Safe Deletion & Reference Integrity:**
  1. Verify whether the `storageKey` / `url` is still referenced by any `ProductImage`, `Category`, `Collection`, or `Banner`.
  2. Delete or reassign the PostgreSQL reference inside a transaction first (if a primary `ProductImage` is deleted, promote the lowest `sortOrder` remaining image to `isPrimary = true`).
  3. Only delete the object from Cloudflare R2 / Cloudinary once zero database records reference that `storageKey`.
  4. Never allow deleting the last active hero banner without either a fallback or an explicit admin confirmation warning.

### 3.4 Non-Breaking Transition Strategy
- Existing static assets in `public/images/` and `public/images/rr/` remain valid fallbacks during Phases 2–5.
- Storefront components accept both relative static paths (`/images/...`) and full HTTPS CDN URLs (`https://cdn.raniroop.in/...`) transparently via `next/image`.
- In Phase 6, existing initial products/categories/banners can be seeded or migrated to cloud storage with zero broken links.
