# MIRA

> **Contemporary Indian Fashion D2C Platform (Manufacturer-Owned)**  
> Quiet luxury, honest textiles & accessible contemporary tailoring — designed, cut, stitched, inspected, and dispatched directly from MIRA's own facility.

---

## Current Status

- **Implemented Scope:** **Stages 0–9 Complete** (Database Schema, Backend Services, Storefront, Customer Account & Auth, Zero-Code Admin Portal, Checkout/Razorpay/COD, Shipping & GST Invoicing, Lean Manufacturing, QC Gate & Unit Economics)
- **Next Step:** Configure `.env` with live PostgreSQL (`DATABASE_URL` / `DIRECT_URL`), run `npx prisma db push && npm run db:seed`, and run Stage 10 E2E + Stage 11 Production Deployment.
- **Roadmap Tracker:** [`DEVELOPMENT_ROADMAP.md`](DEVELOPMENT_ROADMAP.md)
- **Stage-by-Stage Commit Log:** [`CHANGELOG.md`](CHANGELOG.md)
- **Engineering Guardrails:** [`AGENTS.md`](AGENTS.md)

| Stage | Name | Status |
|---|---|---|
| Stage 0–1 | Planning, Architecture & Next.js Foundation | Completed |
| Stage 2 | Database Schema, Money/Tax/Shipping Core & Seed | Completed |
| Stage 3–4 | Quiet Luxury Design System & Customer Storefront | Completed |
| Stage 5 | Auth.js v5 & Customer Account Portal | Completed |
| Stage 6 | Zero-Code Admin Catalogue, Cloudinary & Revalidation | Completed |
| Stage 7–8 | Checkout (Razorpay/COD), Shipping, Returns & GST Invoices | Completed |
| Stage 9 | Lean Manufacturing Batches, QC Gate, Inventory & Unit Economics | Completed |
| Stage 10–11 | Live DB E2E QA & Production Launch | Next |

---

## Implemented Capabilities

1. **100% Dynamic Storefront (`/`, `/men`, `/women`, `/new-in`, `/collections`, `/categories`, `/search`, `/products/[slug]`, `/cart`, `/track`, `/sitemap.xml`):**
   - Homepage with DB-driven **Shop by Category** grid, `3:4` portrait product cards with hover crossfade, URL-persisted facet filters (category, size, colour swatch, fit, custom price range, in-stock), and sorting.
   - PDP with Cloudinary gallery + zoom lightbox, real-time SKU stock badges (`In Stock — X left`), inline intended fit-ease communication (`SLIM`, `REGULAR`, `RELAXED`, `OVERSIZED`), interactive Indian Size Guide Modal (`cm / in` toggle + garment-specific flat measurement diagrams for shirts incl. collar, trousers incl. front rise & thigh, and dresses incl. hip), PIN code serviceability checker, storytelling tabs, and verified customer reviews.
   - Slide-over `CartDrawer` & `/cart` with ₹1,999 free-shipping progress bar, promo codes, and guest-to-user cart merge.
   - Public & account parcel tracking (`/track?order=...`), Resend transactional emails with GST Tax Invoice attachment, and dynamic SEO `sitemap.xml` + `robots.txt`.
2. **Authentication & Customer Account (`/auth/*`, `/account/*`):**
   - Auth.js v5 Credentials + optional Google OAuth (`Continue with Google` on `/auth/login`), password reset tokens, order history, live courier tracking, printable GST tax invoices, 7-day return/exchange requests, full CRUD Indian address book (ISO 3166-2 + GST state codes), and wishlist.
3. **Zero-Code Admin Portal (`/admin/*`):**
   - Role-protected product management console (`/admin/products`) with search, status tabs, inline quick price/stock/publish toggles, plus 5-step `ProductBuilder` (Basic Info, drag-and-drop Cloudinary uploader & thumbnail reordering + inline alt-text, SKU matrix generator saved on create & publish, Indian `cm` size chart builder, shipping & SEO) and instant `revalidateTag` / `revalidatePath`.
   - Parent/subcategory hierarchy (`/admin/categories`), seasonal collections with Cloudinary hero upload (`/admin/collections`), Indian Size Standards, measurement points & matrix previews (`/admin/sizing`), and seller GSTIN + configurable HSN `TaxRate` slabs (`/admin/settings/tax`).
   - Orders & Fulfilment console (`/admin/orders`) with status/search filtering, one-click AWB generation, actual courier rate tracking, and 4×6 thermal PDF label printing via `ShippingProvider` (`MockShippingProvider` & `ShiprocketAdapter`).
   - Returns & Exchanges console (`/admin/returns`) with inspection, `RESTOCK` / `QUARANTINE` / `SCRAP` disposition, replacement SKU reservation, Razorpay refund API integration, and sequential GST Credit Notes.
   - Lean `ProductionBatch` console (`Cutting → Stitching → Finishing → QC`), mandatory `QualityInspection` + dynamic `MeasurementInspection` tolerance gate, SKU `FinishedGoodsInventory` ledger, and admin-only `OrderCostLedger` unit economics (`/admin/profitability`).
4. **Financial, Tiered Pricing & Tax Precision:**
   - All money stored as PostgreSQL signed `BIGINT` integer paise (`rupeesToPaiseBigInt` / `paiseToRupeesString` backed strictly by `decimal.js` with zero floating-point arithmetic), enforcing MIRA's three pricing tiers (`Accessible Essentials` ₹790–₹1,890, `Core Contemporary` ₹1,990–₹3,490, `Elevated Capsule` ₹3,490–₹5,490).
   - Dynamic intra-state (CGST+SGST) vs inter-state (IGST) calculation, atomic stock reservation (`onHandQty - reservedQty - heldQty >= qty`), and timing-safe Razorpay & shipping webhooks with `WebhookEvent` idempotency.

---

## Local Setup & Verification

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables:**
   Copy `.env.example` to `.env` and populate `DATABASE_URL`, `DIRECT_URL`, and `AUTH_SECRET` (never commit `.env`).
3. **Push schema & seed 20 launch garments:**
   ```bash
   npx prisma generate
   npx prisma db push
   npm run db:seed
   ```
   Seeded demo accounts:
   - Admin: `admin@mira.in` / `MiraAdmin@2026`
   - Catalogue Manager: `studio@mira.in` / `MiraStudio@2026`
   - Customer: `aarav@mira.in` / `MiraCustomer@2026`
4. **Run quality checks, tests & production build:**
   ```bash
   npm run typecheck
   npm run lint
   npm test
   npm run build
   ```
5. **Start development server:**
   ```bash
   npm run dev
   ```
