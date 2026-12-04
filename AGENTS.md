# AGENTS.md — MIRA Engineering & Agent Operating Guide

> **Project:** MIRA — Contemporary Indian Fashion D2C Platform (Manufacturer-Owned)  
> **Stage:** Phase 0 — Architecture and Design Specification  
> **Stack:** Next.js (App Router, TypeScript), Tailwind CSS, PostgreSQL, Prisma ORM, Razorpay, Cloudinary (Managed Media), Provider-Independent Shipping (`MockShippingProvider` + `ShiprocketAdapter`)

---

## 1. Purpose and Precedence

This document defines the non-negotiable architectural invariants, domain boundaries, and milestone workflow for AI agents and human engineers working on MIRA. Every implementation PR or agent task must comply with these rules. If an instruction conflicts with the confirmed business model below, clarify first before writing code.

---

## 2. Core Business & Domain Principles

### 2.1 Manufacturer-Owned D2C Brand (Zero Supplier Dropshipping)
- **MIRA is a single-brand, manufacturer-owned D2C clothing label.** MIRA designs, cuts, stitches, finishes, inspects, and sells its own men's and women's contemporary apparel.
- **Own-Facility Production:** Design, pattern grading, cutting, stitching, finishing, and final quality control (QC) are handled within MIRA's own operated facility.
- **No Supplier Fulfilment / Dropshipping:** MIRA is **not** a marketplace, multi-vendor platform, or supplier-fulfilled store. Customer orders are dispatched exclusively by MIRA from its own finished-goods inventory.
- **Role of External Suppliers:** Raw-material vendors supply production inputs (fabric, thread, buttons, zippers, labels, packaging) as procurement counterparties. They **never** receive customer orders, hold sellable customer stock, or dispatch finished goods.
- **Order Splitting:** `FulfilmentGroup` exists solely for operational packaging (e.g. multi-parcel shipments or partial dispatches from MIRA's facility), **never** for supplier assignment.

### 2.2 Brand Positioning & Accessible Tiered Pricing Structure
MIRA is positioned as an **accessible contemporary brand** ("customers feel the elevated brand aesthetic while staying genuinely affordable"). 

To balance accessibility with elevated garment design, MIRA implements a **tiered pricing spectrum**:
1. **Accessible Everyday Essentials:** ₹790 – ₹1,890 (tees, basic knit polos, cotton everyday tops, loungewear).
2. **Core Contemporary & Tailored Separates:** ₹1,990 – ₹3,490 (linen shirts, poplin shirts, relaxed pleat trousers, everyday dresses).
3. **Elevated Capsule, Co-ords & Outerwear:** ₹3,490 – ₹5,490 (structured blazers, premium outerwear, artisan co-ord sets, occasion dresses).

*Rule:* Never strip away either tier. Retain both accessible entry essentials and premium tailored pieces in catalogue models, wireframes, and seed data. All sample launch products for essentials remain below ₹2,000.

### 2.3 Variant & SKU Model
- MIRA launches as a focused brand with **20–50 products** (~150–400 individual SKUs).
- **Never conflate Product count with SKU count.** A `Product` represents a style/design. A `ProductVariant` is a sellable SKU (`product + colour + size`) with its own `skuCode`, barcode/EAN, price, and finished-goods stock.
- Stock, reservations, and prices are managed strictly at the **ProductVariant (SKU)** level.

### 2.4 Indian-Market Sizing & Finished-Garment Measurement Engine
- **Sizing Reference:** Tailored specifically for the **Indian market**. Do not claim formal BIS or government standard certification unless verified and approved.
- **Finished-Garment Measurements:** Primary size-chart data represents the **actual measured dimensions of the finished, stitched garment**, stored internally in **centimetres (`cm`)**.
- **Customer UI Conversion:** Customer-facing size guides show cm with an optional or dual inch toggle (`cm / in`).
- **Garment-Specific Points:** Measurement points differ by garment category (e.g., chest, shoulder, sleeve, body length for shirts; waist, hip, inseam, outseam, leg opening for trousers). Never apply a single universal chart to all garment types.
- **Fit & Ease Separation:** Distinctly separate body dimensions, finished-garment dimensions, and garment ease (regular, slim, relaxed, oversized).
- **Tolerance & QC Inspection:** Production inspection compares physical finished garments against the approved `ProductSizeSpecification` and `MeasurementTolerance` table.

### 2.5 Lean Own-Facility Manufacturing & Quality Control (v1 Scope)
- **Lean v1 Manufacturing:**
  - One production facility and one finished-goods stock/dispatch location.
  - Track `ProductionBatch` by SKU/run: records planned vs. actual output and simple progress across **Cutting → Stitching → Finishing → QC**.
  - Retain the exact `PatternVersion` and `ProductSizeSpecification` version used for each batch.
  - Record basic batch manufacturing costs (material, direct labour, overhead) manually where known, clearly marking actual vs. estimated.
- **Quality Control Gate (Non-Negotiable):**
  - Production output **cannot** enter sellable finished-goods inventory until inspected and accepted via `QualityInspection` and `MeasurementInspection`.
  - Rejected, held, and rework quantities must never be marked as sellable stock.
- **Explicit Non-Goals for v1:**
  - Do **not** build automated procurement ERP, supplier purchase orders/receipts, automated BOM consumption, detailed WIP valuation, machine scheduling, workforce timekeeping, or payroll.

### 2.6 Fully Portal-Managed, Database-Driven Product Catalogue (Zero Developer Dependency)
- **Zero-Code Catalogue Independence:** Once live, the project owner and authorised staff must be able to add, edit, update, preview, publish, and archive products **entirely through the Admin Portal** without writing code, filing developer tickets, or running manual database scripts.
- **100% Dynamic Storefront Rendering:** Product data must **never** be hardcoded into frontend components. All storefront pages (Homepage, Men's/Women's PLPs, PDPs, Search, Category filters) render dynamically from PostgreSQL database records.
- **Automatic Storefront Updates & Cache Revalidation:** When an admin publishes or updates a product in the portal, changes must reflect on the storefront immediately without requiring website redeployment. The system must use Next.js on-demand cache revalidation (`revalidateTag` / `revalidatePath`) triggered on publish/save.
- **Managed Media Storage (Cloudinary):** Image uploads must be handled via managed storage (Cloudinary or S3-compatible CDN) through direct signed uploads. Database records store image URLs, public IDs, dimensions, alt text, and sort orders — **never** binary image blobs in PostgreSQL.
- **Non-Technical Admin Usability:** Forms must have clear labels, field validation, image previews, drag-and-drop image reordering, primary image selection, and unambiguous draft/publish workflows accessible to non-technical users.

### 2.7 Visual Prototype Gate
- Do **not** wire PostgreSQL, Prisma, Razorpay, Cloudinary, or shipping APIs until the **Visual Prototype** (Brand identity, Homepage, Men's/Women's PLP, PDP, Size Guide, Cart/Checkout preview, Mobile navigation) is built with mock SKU data and explicitly approved by the project owner.

---

## 3. Strict Architectural Boundaries

### 3.1 Shipping Provider Abstraction (`src/lib/shipping/`)
- Core order management, checkout, and fulfilment logic must **never** import or depend on Shiprocket SDKs, endpoints, or response shapes directly.
- All shipping operations go through a `ShippingProvider` interface:
  - `checkServiceability`
  - `calculateRates`
  - `createShipment`
  - `generateLabel`
  - `getTracking`
  - `cancelShipment`
  - `verifyWebhook`
- `MockShippingProvider` must be implemented first for local development and automated tests.
- `ShiprocketAdapter` implements `ShippingProvider` and translates Shiprocket payloads, errors, timeouts, and retries into MIRA's normalized domain types. MIRA is always the dispatch owner.

### 3.2 Address State-Code Contract
Do not overload a single `stateCode` string with varying formats. Store:
- `stateSubdivisionCode`: Canonical ISO 3166-2 code (e.g., `IN-DL`, `IN-MH`, `IN-KA`).
- `gstStateCode`: Two-digit GST state/UT code string (e.g., `07`, `27`, `29`).
- Map these to carrier-specific names/codes strictly inside the shipping adapter.

### 3.3 Dedicated GST & Invoicing Module (`src/lib/tax/` & `src/lib/invoicing/`)
- **Clean Separation:** Tax determination and calculation are isolated from checkout UI and payment gateway logic.
- **Never Hardcode Tax Rates:** Tax rates come from configurable database records linked to product HSN codes and configurable seller registration settings (`TaxSettings`).
- **Intra-state vs. Inter-state:** Determine CGST + SGST vs. IGST dynamically based on place-of-supply rules and seller registration.
- **Snapshots:** Store immutable tax snapshots on every order line (`OrderTaxLineSnapshot`) and order (`OrderTaxSnapshot`) at order creation time.
- **Sequential Invoicing & Credit Notes:** Support transaction-safe sequential invoice numbering, PDF tax invoices, and credit notes for returns/cancellations.
- **Compliance Disclaimer:** All tax logic and invoice templates are provisional until validated by a qualified Indian Chartered Accountant / tax professional prior to production launch.

### 3.4 Financial Correctness & Decimal Safety
- **Integer Paise Storage:** Store all monetary values as PostgreSQL signed `BIGINT` integer paise (Prisma `BigInt`, e.g., `₹1,999.00` = `199900`).
- **Safe JSON Serialization:** Serialize Prisma `BigInt` safely (as numeric strings or safe numbers) across API and Server Component boundaries.
- **Arbitrary-Precision Math:** Use `decimal.js` for tax rates, percentage splits, and discount allocations. **Never** use IEEE-754 floating-point arithmetic (`number` floats) for financial calculations.
- **Deterministic Rounding:** Round line-item taxes deterministically using a single documented half-up policy inside `src/lib/tax/`.

### 3.5 Internal Manufacturing Cost & Profitability Isolation (`src/lib/operations/`)
- Track actual unit economics: selling price, manufacturing cost (material + labour + overhead), packaging, shipping, payment gateway fees, taxes, refunds, and contribution margin.
- **Security Invariant:** Internal manufacturing costs, labour costs, gateway fees, and margin figures must **never** be exposed in public API responses, RSC payloads sent to storefront clients, or customer-facing pages.

---

## 4. Security & Reliability Guardrails

1. **Admin RBAC:** All `/admin` routes and `/api/admin/*` endpoints must verify authenticated admin roles server-side (`ADMIN` or `CATALOGUE_MANAGER`).
2. **Server-Authoritative Pricing & Stock:** Checkout must always compute totals, discounts, shipping, and GST on the server from DB SKU prices — never trust client-submitted totals.
3. **On-Demand Cache Revalidation:** Publishing, editing, or archiving products in the Admin Portal must invoke server-side tag revalidation (`revalidateTag('catalogue')`, `revalidateTag('product-${slug}')`) so storefront caches update immediately with zero code changes and zero redeployments.
4. **Media Validation:** Image uploads must enforce strict MIME type checks (WEBP, JPEG, PNG), a 5MB maximum file size limit, and aspect-ratio guidance (3:4 portrait) before generating Cloudinary signatures.
5. **Webhook Verification & Idempotency:** Verify Razorpay signatures and shipping provider webhook signatures using constant-time comparison; record `WebhookEvent` with provider event IDs for idempotent processing.
6. **Atomic Stock Reservation:** Decrement/reserve SKU stock inside database transactions (`prisma.$transaction`) with conditional checks (`onHandQty - reservedQty - heldQty >= quantity`) to prevent overselling.
7. **No Secrets in Git:** Keep `.env` untracked; maintain `.env.example` with placeholder keys only.

---

## 5. Milestone Workflow & Definition of Done

Follow the sequence in [`docs/EXECUTION_PLAN.md`](docs/EXECUTION_PLAN.md):
1. **Phase 0 — Planning & Architecture** (Current)
2. **Prototype Gate — Visual Storefront Prototype** (Mock data, full tiered pricing, size guide, UX sign-off)
3. **Milestone 1 — Foundation** (PostgreSQL, Prisma schema, Auth RBAC, Money/State utilities)
4. **Milestone 2 — Catalogue, Indian Sizing & SKU Model** (Dynamic DB queries, size specs, Cloudinary setup)
5. **Milestone 3 — Finished Goods Inventory & Lean Own-Facility Production** (Batches, Cutting/Stitching/Finishing, QC gate)
6. **Milestone 4 — Shopping Experience** (Homepage, Collections, PLP, PDP, Size Guide, Cart, Wishlist, Reviews)
7. **Milestone 5 — Administration** (Complete portal-managed catalogue workflow, image upload/reorder, draft/publish lifecycle, on-demand revalidation, production batches, QC, inventory)
8. **Milestone 6 — Transactions & Checkout** (Checkout, Razorpay, COD, Atomic reservation)
9. **Milestone 7 — Operations** (Shipping abstraction, MIRA dispatch, Returns/Exchanges, GST Invoicing, Profitability)
10. **Milestone 8 — Launch & Production Verification**

Before marking any milestone complete:
- TypeScript compiles cleanly (`tsc --noEmit`).
- Relevant unit/integration tests pass.
- Non-technical admin usability test passes (product creation, image upload, variant setup, and publishing verified without developer aid).
- Cache revalidation verified: published product reflects on storefront without redeployment.
- No customer-facing endpoint leaks internal cost or manufacturing data.
- Relevant docs are updated if schema or interfaces changed.
- `README.md`, `CHANGELOG.md`, and `DEVELOPMENT_ROADMAP.md` are updated with the stage's new features, commit changes, and verification results, and changes are committed and pushed to `origin main`.
