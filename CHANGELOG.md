# Changelog

All notable changes, architectural milestones, and new features implemented in **MIRA** are documented in this file stage-by-stage and commit-by-commit.

---

## [Accessible Tiered Pricing & Zero-Float Paise Enforcement (Section 7)] — (2026-12-04)

### New Features & Enhancements Added
- **Centralized Pricing Tier Architecture (`lib/pricing/tiers.ts`):**
  - Defined `MIRA_PRICING_TIERS` (`Tier 01 · Accessible Essentials` ₹790–₹1,890 below ₹2,000, `Tier 02 · Core Contemporary` ₹1,990–₹3,490, `Tier 03 · Elevated Capsule & Sets` ₹3,490–₹5,490) and `classifyPricingTier()`.
  - Integrated `MIRA_PRICING_TIERS` into the Homepage tier strip (`app/(storefront)/page.tsx`), PLP facet filters (`components/storefront/PlpBrowser.tsx`), and Admin product pricing/builder indicators (`app/admin/products/page.tsx`, `components/admin/ProductBuilder.tsx`).
- **End-to-End Integer Paise & `Decimal.js` Enforcement (`lib/money/index.ts`, `lib/utils.ts`):**
  - Added `rupeesToPaiseBigInt`, `rupeesToPaiseNumber`, `paiseToRupeesString`, and `paiseToRupeesNumber` backed by `decimal.js` (`ROUND_HALF_UP`).
  - Eliminated IEEE-754 floating-point `* 100` / `/ 100` monetary arithmetic across `formatPaiseToINR` (`lib/utils.ts`), `ProductBuilder`, `/admin/products/[id]/edit`, `/api/admin/products/quick`, `/admin/production/new`, `PlpBrowser`, `ShiprocketAdapter`, `cart.service.ts`, `checkout.service.ts`, and `lib/invoicing/index.ts`.
- **Verification:** `npm test` (`tests/core.test.ts` **9/9 passed**), `npm run typecheck` (0 errors), `npm run lint` (0 errors), `npm run build` (exit 0, 46 static/dynamic build entries).

---

## [Indian Sizing & Fit Ease Architecture (Section 6)] — (2026-12-04)

### New Features & Enhancements Added
- **Shared Sizing & Fit-Ease Domain Module (`lib/sizing/standards.ts`):**
  - Centralized all garment-specific measurement definitions (stored in flat `cm`) and standardized `FIT_EASE_PROFILES` (`SLIM` +2–4 cm, `REGULAR` +4–6 cm, `RELAXED` +6–9 cm, `OVERSIZED` +10–14 cm).
  - Completed garment-specific measurement coverage across `SHIRTS` (`Chest`, `Shoulder`, `Length`, `Sleeve`, **`Collar`**), `TROUSERS` (`Waist`, `Hip`, **`Front Rise`**, **`Thigh`**, `Inseam`, `Leg Opening`), and `DRESSES` (`Bust`, `Waist`, **`Hip`**, `Length`).
- **Storefront PDP & Size Guide Enhancements (`components/storefront/SizeGuideModal.tsx`, `components/storefront/PdpView.tsx`, `services/catalogue.service.ts`):**
  - Added dedicated flat-garment measurement diagrams for **SHIRTS**, **TROUSERS**, and **DRESSES** (including Collar, Front Rise, Thigh, Leg Opening, Dress Waist, and Hip points).
  - Added an interactive 4-step **Intended Fit & Ease** scale (`SLIM` · `REGULAR` · `RELAXED` · `OVERSIZED`) with ease allowances and drape guidance inside `SizeGuideModal`, PDP inline summary, and Fit accordion tab.
  - Highlighted the customer's currently selected PDP size row inside `SizeGuideModal`, keeping one-click `CM` / `INCHES` unit toggle.
- **Seed Idempotency & Zero-Code Admin Sizing (`prisma/seed.ts`, `app/admin/sizing/page.tsx`, `app/admin/sizing/charts/new/page.tsx`, `app/api/admin/sizing/charts/route.ts`, `components/admin/ProductBuilder.tsx`, `app/api/admin/products/[id]/route.ts`):**
  - Updated `prisma/seed.ts` and `/api/admin/sizing/charts` to upsert all 15 garment measurement points and entries across Shirts, Trousers, and Dresses.
  - Added live `cm → in` conversion previews inside `/admin/sizing/charts/new`, standardized Fit Ease overview on `/admin/sizing`, and automatic default `easeNotes` sync in `ProductBuilder` and product save APIs.
- **Verification:** `npm test` (`tests/core.test.ts` **8/8 passed**), `npm run typecheck` (0 errors), `npm run lint` (0 errors), `npm run build` (exit 0, 46 static/dynamic build entries).

---

## [Complete Website Sitemap Parity (Section 5)] — (2026-12-04)

### New Features & Enhancements Added
- **Storefront Discovery, SEO & Account Completeness:**
  - Added DB-driven **Shop by Category** grid to the Homepage (`app/(storefront)/page.tsx`) linking directly to `/categories/[slug]`.
  - Added dynamic XML sitemap (`app/sitemap.ts`) covering all storefront routes, active products, categories, and collections, plus `app/robots.ts`.
  - Added optional **Continue with Google** OAuth button (`signIn("google")`) on `/auth/login` when Google OAuth is configured (`app/auth/login/page.tsx`).
  - Added full address editing (`PUT /api/account/addresses`) and atomic `setDefaultOnly` toggling on `/account/addresses`.
- **Admin Catalogue, Hierarchy & Collections Management:**
  - Upgraded `/admin/products` with live keyword search (`?q=`), status filters (`ACTIVE`, `DRAFT`, `ARCHIVED`), and inline quick-actions (`components/admin/AdminProductQuickActions.tsx`, `app/api/admin/products/quick/route.ts`) for instant price/stock edits and Publish/Archive toggles with `revalidateTag` purge.
  - Upgraded `/admin/categories` and `/api/admin/categories` with parent/subcategory hierarchy (`parentId`), `bannerUrl`, `sortOrder`, and `isActive` toggles.
  - Upgraded `/admin/collections` and `/api/admin/collections` with signed Cloudinary hero banner image upload and active toggle controls.
- **Indian Sizing Governance & Configurable HSN GST Slabs:**
  - Upgraded `/admin/sizing` to inspect **Size Standards & Graded Sizes**, **Garment Measurement Points (cm)**, and expandable **Approved Size Chart** matrices (`cm` and `in`).
  - Upgraded `/admin/settings/tax` and `/api/admin/tax-settings` with Seller `registeredAddress` (`line1`, `city`, `postalCode`) persistence and configurable HSN `TaxRate` slab management (`POST /api/admin/tax-settings`, `decimal.js` precision).
- **Verification:** `npm test` (7/7 passed), `npm run typecheck` (0 errors), `npm run lint` (0 errors), `npm run build` (exit 0, 46 static/dynamic build entries).

---

## [End-to-End Admin Operational Journey Polish] — (2026-12-04)

### New Features & Enhancements Added
- **Zero-Code Product Builder (`components/admin/ProductBuilder.tsx`, `app/api/admin/products/route.ts`):**
  - Enabled saving SKU variants directly on initial product creation (`POST /api/admin/products`) and auto-saving latest edits before publishing.
  - Added true HTML5 drag-and-drop image upload dropzone, drag-and-drop thumbnail card reordering (dragging to Position 1 promotes to Primary hero), and inline alt-text editing.
- **Production Batches & Dynamic QC Measurement Gate (`app/admin/production/new/page.tsx`, `app/admin/qc/page.tsx`, `app/api/admin/qc/inspections/route.ts`):**
  - Added optional custom `batchNumber` override (e.g. `MB-26-041`).
  - Upgraded `/admin/qc` to load every finished-garment measurement point (`expectedCm` & `toleranceCm`) from the batch's `ProductSizeSpecification -> SizeChartEntry` with live `PASS / OUT OF TOL` inspection feedback.
- **Orders Search, Actual Shipping Cost & 4×6 Thermal Label (`app/admin/orders/page.tsx`, `app/api/admin/orders/[id]/ship/route.ts`, `app/api/admin/shipments/label/route.ts`):**
  - Added order status tabs and search query bar (`?status=&q=`).
  - Recorded `actualShippingCostPaise` from `ShippingProvider.calculateRates()` onto `Shipment` and `OrderCostLedger`.
  - Upgraded `/api/admin/shipments/label` with `@page { size: 4in 6in }` CSS and one-click Print / Save Thermal PDF button.
- **Returns, Exchanges, Razorpay Refunds, Credit Notes & Profitability (`app/api/admin/returns/route.ts`, `app/admin/returns/page.tsx`, `app/admin/profitability/page.tsx`):**
  - Added live Razorpay Refunds API integration (`POST /v1/payments/{id}/refund`) with test sandbox fallback.
  - Added replacement SKU selection, atomic stock reservation, `ExchangeCase` & linked replacement order creation for `EXCHANGE` requests.
  - Updated `OrderCostLedger` with tax-exclusive `refundedAmountPaise` and restocked COGS recovery, plus aggregate margin KPI cards on `/admin/profitability`.
- **Verification:** `npm test` (7/7 passed), `npm run typecheck` (0 errors), `npm run lint` (0 errors), `npm run build` (exit 0).

---

## [End-to-End Customer Journey Polish & Resend Emails] — (2026-12-04)

### New Features & Enhancements Added
- **Transactional Emails via Resend (`lib/email/resend.ts`):**
  - Implemented `sendOrderConfirmationEmail` attaching the generated GST Tax Invoice (`MIRA-INV/...`) on COD confirmation, Razorpay verification, and `payment.captured` webhook.
  - Implemented `sendShipmentDispatchedEmail` (courier name, AWB, live `/track?order=...` link), `sendPasswordResetEmail` (15-min reset link), and `sendRefundConfirmationEmail` (refund + Credit Note reference).
- **Checkout Idempotency & Interactive Razorpay Modal (`app/(storefront)/checkout/page.tsx`):**
  - Enforced `idempotencyKey` deduplication across `POST /api/checkout/orders` and `POST /api/payments/razorpay/verify`.
  - Added Razorpay `<Script>` integration plus an interactive UPI/Card/Netbanking Sandbox Modal when test keys aren't configured.
- **PLP Colour Swatch & Custom Price Range Filters (`components/storefront/PlpBrowser.tsx`):**
  - Added colour swatch facet filters (`Warm Oat`, `Charcoal`, `Chalk White`, etc.), `₹1,000 – ₹2,500` quick range + custom Min/Max ₹ inputs, and wired `colour` query persistence across `/men`, `/women`, `/new-in`, `/collections/[slug]`, `/categories/[slug]`, and `/search`.
- **PDP Stock Badge & Public Order Tracker:**
  - Updated `PdpView.tsx` to display exact `In Stock — {stock} left` availability badges.
  - Added public `/track` page (`app/(storefront)/track/page.tsx`) for live courier timeline lookup from dispatch emails and footer links.
- **Verification:** `npm test` (6/6 passed), `npm run typecheck` (0 errors), `npm run lint` (0 errors), `npm run build` (exit 0, 44/44 routes).

---

## [Stages 2–9] — Full Platform Implementation (2026-12-04)

### New Features & Modules Added
- **Stage 2 — Database & Backend Architecture:**
  - Authored complete relational `prisma/schema.prisma` (Identity/Auth, Catalogue/Cloudinary Media/SKUs, Indian Sizing & Tolerances, Lean Production Batches, QC & Measurement Inspections, Finished Goods Inventory & Movements, Cart/Coupons/Reviews, Orders/Payments/Fulfilment/Shipments/Webhooks, Returns/Exchanges/Refunds, GST Tax Settings/Rates/Snapshots/Invoices/Credit Notes, and Admin Cost Ledger).
  - Implemented `lib/money/index.ts` (`decimal.js` paise arithmetic, `extractInclusiveTax`, `allocateProportionally`, `cmToInches`, `serializeJsonSafe`) and `lib/utils/state.ts` (36 Indian states/UTs mapping ISO 3166-2 + 2-digit GST codes).
  - Implemented `lib/shipping/` (`ShippingProvider` interface, `MockShippingProvider`, `ShiprocketAdapter`), `lib/tax/index.ts` (dynamic CGST+SGST vs IGST engine), `lib/invoicing/index.ts` (sequential FY invoice/credit-note numbering + HTML tax invoice renderer), and `lib/operations/profitability.ts` (admin-only unit economics).
  - Created `prisma/seed.ts` seeding 20 MIRA garments across Essentials (₹790–₹1,890), Core Contemporary (₹1,990–₹3,490), and Elevated Capsule (₹3,490–₹5,490), Indian `cm` size charts, QC-accepted batches, inventory, tax slabs, coupons, and demo accounts.
- **Stages 3 & 4 — Design System & Storefront:**
  - Built `StorefrontShell` (announcement bar, sticky header, expandable search, mobile accordion drawer, 4-column footer), `ProductCard` (`3:4` portrait crossfade), `PlpBrowser` (faceted URL-persisted filters & sort), `SizeGuideModal` (`cm/in` toggle + flat-garment SVG diagram), `PdpView` (gallery lightbox, SKU stock badges, PIN serviceability checker, reviews), and Zustand `CartDrawer`.
  - Added Storefront pages (`/`, `/men`, `/women`, `/new-in`, `/collections`, `/collections/[slug]`, `/categories/[slug]`, `/search`, `/products/[slug]`, `/cart`, `/about`, `/policies/[slug]`) and Catalogue/Cart/Wishlist/Reviews APIs.
- **Stage 5 — Authentication & Customer Account Portal:**
  - Configured Auth.js v5 (`lib/auth/auth.ts`, `lib/auth/rbac.ts`) with Credentials, optional Google OAuth, and guest cart merge on login.
  - Built `/auth/*` pages and `/account` portal (Dashboard, Order History & Live Tracking, GST Invoice print view, Return/Exchange submission, Indian Address Book, Wishlist, Profile).
- **Stage 6 — Zero-Code Admin Portal:**
  - Built protected `/admin` shell, `/admin/products` listing, 5-step `ProductBuilder` (Storytelling, Cloudinary direct signed uploader + URL fallback + reordering, SKU Matrix generator, Sizing selector, Shipping & SEO), `/admin/categories`, `/admin/collections`, `/admin/sizing` & `/admin/sizing/charts/new`, and instant `revalidateTag`/`revalidatePath` on publish/archive.
- **Stages 7 & 8 — Checkout, Payments, Shipping & GST Invoicing:**
  - Built `/checkout` & `/checkout/confirmation/[id]` with server-authoritative quotes, Razorpay order/HMAC verify + COD rules, atomic transaction stock reservation, and idempotent webhooks (`/api/webhooks/razorpay`, `/api/webhooks/shipping/[provider]`).
  - Built `/admin/orders/[id]` (AWB generation + 4×6 label print), `/admin/returns` (inspection, restock disposition, refunds, sequential GST Credit Notes), `/admin/invoices`, and `/admin/settings/tax`.
- **Stage 9 — Lean Manufacturing, QC Gate, Inventory & Unit Economics:**
  - Built `/admin` executive overview, `/admin/production` & `/admin/production/new`, `/admin/qc` (mandatory QC & measurement tolerance gate before stock becomes sellable), `/admin/inventory` (SKU ledger + audit movements), and `/admin/profitability` (isolated `OrderCostLedger` analytics).
- **Verification:**
  - Added `tests/core.test.ts` (5/5 passing) and verified `npx prisma generate`, `npm run typecheck`, `npm run lint`, and `npm run build` with 0 errors.

---

## [Stage 1] — Project Initialization & Technical Foundation (2026-11-16 / Synced 2026-12-04)

### New Features & Foundations Added
- **Next.js App Router + TypeScript Application:** Initialized Next.js `15.1.7` with React `19`, TypeScript `5.7.3`, and strict compiler checking.
- **Design System Tokens & Styling:** Configured Tailwind CSS `3.4.17` (`tailwind.config.ts`) and `app/globals.css` with MIRA's Warm Stone & Quiet Luxury palette.
- **UI Primitives (`components/ui/`):** Added reusable `Button`, `Badge`, and `Card` primitives.
- **Database & Environment Plumbing:** Configured `prisma/schema.prisma`, Prisma singleton (`lib/db/prisma.ts`), Zod env schema (`lib/validations/env.ts`), `.env.example`, and `/api/health`.
- **Repository & Documentation Setup:** Initialized GitHub repo on `origin/main` with `README.md` and `CHANGELOG.md`.

---

## [Stage 0] — Planning & Architecture Specification (2026-11-16)

### Specifications Created
- Authored `AGENTS.md`, `DEVELOPMENT_ROADMAP.md`, `MIRA_12_STAGES_ROADMAP_REFERENCE.md`, and 7 technical architecture specifications in `docs/`.
