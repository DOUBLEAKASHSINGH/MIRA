# MIRA — Development Execution Plan

This execution plan reflects MIRA's confirmed **manufacturer-owned D2C model**, **accessible contemporary fashion brand positioning** ("customers feel the elevated brand aesthetic while staying genuinely affordable"), and **100% portal-managed, zero-code catalogue management**.

---

## 1. Core Execution Principles

1. **Own-Facility Production & Fulfilment (Zero Supplier Dropshipping):**  
   MIRA cuts, stitches, finishes, inspects, and ships all garments directly from its own facility and finished-goods warehouse. External suppliers are vendors of raw materials (fabric, trims, packaging) in a later procurement phase.
2. **Accessible Tiered Pricing Spectrum:**  
   Retain both the accessible entry essentials (₹790–₹1,890) and the core contemporary/tailored pieces (₹1,990–₹5,490) across all prototypes, seed data, and tests. All sample launch products for everyday essentials remain below ₹2,000.
3. **Indian Sizing & Finished-Garment Measurement Engine:**  
   Authoritative dimensions are recorded in centimetres (`cm`) for finished garments laid flat, with product-specific size guides and interactive inch conversion.
4. **Fully Portal-Managed Catalogue (Zero Developer Dependency):**  
   Once live, adding, updating, or archiving products requires zero code modifications and zero redeployments. All catalogue data is database-driven, with direct Cloudinary media uploads and instant Next.js on-demand cache revalidation.
5. **Visual Prototype Gate Before Backend Wiring:**  
   No PostgreSQL, Prisma, Razorpay, Cloudinary, or carrier APIs will be connected until the visual prototype is reviewed and approved by the project owner.

---

## 2. Phased Milestone Roadmap

### Phase 0: Planning & Architecture *(Current Deliverable)*
- **Scope:**
  - `AGENTS.md`: Non-negotiable domain boundaries, D2C invariants, portal catalogue independence, and security guardrails.
  - `docs/PROJECT_REQUIREMENTS.md`: Functional requirements, customer/admin journeys, sitemap.
  - `docs/SYSTEM_ARCHITECTURE.md`: Modular monolith design, portal publishing workflow, on-demand cache revalidation, Cloudinary media architecture, and unit profitability.
  - `docs/DATABASE_DESIGN.md`: Relational schema covering auth, enriched portal-managed product attributes, Cloudinary media metadata, Indian sizing, lean production batches, QC gates, finished inventory, checkout, orders, returns, and GST.
  - `docs/DESIGN_SYSTEM.md`: Minimalist Quiet Luxury UI specification, accessible tiered pricing rules, size guide modal spec, and 9 complete wireframes (including the non-technical admin product builder).
  - `docs/API_DESIGN.md`: Complete Route Handler & Server Action endpoint contracts.
  - `docs/THIRD_PARTY_INTEGRATIONS.md`: Cloudinary, Razorpay, Shiprocket, Resend, Neon, and Vercel technical contracts.
- **Exit Criteria:** Project owner approval of documentation, business model, and design tokens.

---

### Prototype Gate: Visual Storefront Prototype *(Mock Data Only — No Backend)*
- **Scope:**
  - Initialize Next.js (App Router, TypeScript, Tailwind CSS) with MIRA design tokens (warm alabaster `#F7F5F0`, charcoal `#181816`, bronze `#8C5E3C`).
  - Seed mock catalogue (12–16 representative styles across Men's & Women's) covering the complete pricing spectrum (₹790 to ₹5,490).
  - Build interactive screens for visual approval:
    1. Brand identity, navigation header, and announcement bar (Complimentary shipping above ₹1,999).
    2. Editorial Homepage (lookbook hero, capsule dual-split, curated arrivals grid).
    3. Men's & Women's Product Listing Pages (PLP) with category tabs and facet filters.
    4. Product Detail Page (PDP) with 3:4 portrait gallery, variant colour swatches, and size selection.
    5. Interactive Product-Specific Size Guide Modal with cm/inches toggle and flat-garment measuring diagram.
    6. Shopping Bag slide-over drawer and mobile navigation drawer (375px responsive).
    7. Clean mobile-first checkout preview.
- **Exit Criteria:** Project owner approves the visual identity, photography art direction, typography rhythm, product cards, and mobile shopping experience before backend wiring begins.

---

### Milestone 1: Foundation & Identity
- **Scope:**
  - PostgreSQL setup and Prisma ORM configuration.
  - NextAuth-standard database session & account linking (`Account`, `Session`, `VerificationToken`).
  - Server-side customer vs. admin Role-Based Access Control (`CUSTOMER`, `ADMIN`, `CATALOGUE_MANAGER`).
  - Decimal-safe monetary utilities: standardizing on PostgreSQL signed `BIGINT` integer paise with safe JSON serialization.
  - Address schema supporting separated `stateSubdivisionCode` (ISO `IN-DL`) and `gstStateCode` (`07`).
- **Exit Criteria:** Database migrates cleanly; auth flows and admin route guards pass automated integration tests; money utilities pass decimal precision tests.

---

### Milestone 2: Catalogue, Indian Sizing & SKU Model
- **Scope:**
  - Hierarchical Categories & curated Collections.
  - Products schema with full attributes (short/full descriptions, highlights, care, weight, package dimensions, tags, SEO meta).
  - Cloudinary integration: secure signed upload endpoints, format validation (JPEG, PNG, WEBP), 5MB size limit, and `ProductImage` metadata sync.
  - Sizing schema: `SizeStandard`, `Size`, `GarmentMeasurement` (points in `cm`), `SizeChart`, `SizeChartEntry`, and `ProductSizeSpecification`.
  - Dynamic database queries for storefront PLP, PDP, and collections (zero hardcoded products).
  - Seed script populating 20–50 products with tiered pricing (₹790 to ₹5,490) and approved size specs.
- **Exit Criteria:** Products queryable dynamically from DB; Cloudinary media uploads store CDN URLs and public IDs; size specs return finished dimensions in `cm` with inch conversion helper.

---

### Milestone 3: Finished Goods Inventory & Lean Own-Facility Production
- **Scope:**
  - `InventoryLocation` and SKU-level `FinishedGoodsInventory`.
  - Lean own-facility `ProductionBatch` tracking: Cutting → Stitching → Finishing → QC.
  - Quality Control Gate: `QualityInspection` and `MeasurementInspection` verifying finished garments against tolerances.
  - Invariant enforcement: Only QC-accepted garments create sellable `FinishedGoodsMovement` receipts.
  - Basic manual batch cost logging (`ProductionCostRecord` for material, labour, overhead).
- **Exit Criteria:** Batch progress updates operate cleanly; garments cannot be sold without QC acceptance; stock movements are 100% auditable.

---

### Milestone 4: Shopping Experience
- **Scope:**
  - Connect visual storefront prototype to live Prisma database queries.
  - Homepage, Men's & Women's PLPs, facet filters (category, size, colour, price tier).
  - PDP with real-time SKU stock badges ("In Stock", "Only 2 left", "Sold Out").
  - Persistent Wishlist and Cart (supporting guest session carts merged seamlessly upon login).
  - Moderated verified-purchase Customer Reviews.
- **Exit Criteria:** Complete browsing and cart addition workflow operating with sub-second page loads and zero internal cost leakage.

---

### Milestone 5: Administration & Non-Technical Product Management
- **Scope:**
  - Admin authentication & role-based permissions (`ADMIN`, `CATALOGUE_MANAGER`).
  - **Complete Portal-Managed Product Workflow:**
    - Non-technical form builder: Name, auto-slug, short description, full description, highlights, care, weight, package dimensions, SEO tags.
    - Media Uploader: Multi-image Cloudinary upload, live previews, drag-and-drop sort reordering, primary 3:4 image selection, alt text.
    - SKU Matrix Generator: Select colours (name + hex) and sizes → generate SKUs with barcode, selling price, and compare-at MRP.
    - Sizing Selector: Link product to an existing size chart or build a custom garment chart with cm finished dimensions.
    - Publishing State Machine: `DRAFT` → Live Storefront `PREVIEW` → Validation Gate → `ACTIVE` (Published) / `ARCHIVED`.
    - **On-Demand Cache Revalidation:** Server action triggers `revalidateTag` and `revalidatePath` so updates appear on the live storefront instantly without redeployment.
  - Production batch console & QC inspection entry.
  - Inventory adjustment console with audit reason codes.
  - Order overview & fulfillment packaging queue.
- **Exit Criteria:** **Non-technical admin usability test passes:** an authorized person creates a new garment, uploads images, generates 12 SKU variants, sets pricing, and publishes it entirely through the portal without developer aid; product appears immediately on the live storefront.

---

### Milestone 6: Transactions & Checkout
- **Scope:**
  - Server-authoritative checkout calculation (delivery address validation, courier quote using product weight/dimensions, GST preview).
  - Razorpay Integration: Order creation, client checkout modal, server-side HMAC signature verification, and idempotent webhook reconciliation (`WebhookEvent`).
  - Cash on Delivery (COD): Configurable eligibility and collection rules.
  - Atomic Order Creation: Decrement/reserve SKU stock inside a database transaction (`onHand - reserved - held >= qty`); freeze `OrderTaxSnapshot` and `OrderTaxLineSnapshot`.
- **Exit Criteria:** Prepaid Razorpay payments and COD orders complete atomically; duplicate webhooks handled safely; insufficient stock aborts checkout without orphaned charges.

---

### Milestone 7: Operations, Fulfilment, Returns, GST & Profitability
- **Scope:**
  1. **Shipping Abstraction:** Implement `ShippingProvider` interface, `MockShippingProvider`, and `ShiprocketAdapter`. Wire parcel creation, AWB generation, shipping labels, and tracking history (`ShipmentEvent`).
  2. **MIRA Fulfilment:** Dispatch packages from MIRA's finished-goods warehouse (supporting multi-parcel dispatches via `FulfilmentItem`).
  3. **Returns, Exchanges & Refunds:** Return request workflow, physical inspection, restock disposition, exchange replacement orders, and Razorpay/bank refunds.
  4. **GST & Invoicing:** Configurable `TaxSettings`, transaction-safe `InvoiceSequence`, automated PDF tax invoices, and credit notes for refunds.
  5. **Operations Profitability Dashboard:** Admin analytics reporting Net Revenue, Gross Margin (post-manufacturing cost), and Estimated Contribution Margin, filterable by date, category, and style.
- **Exit Criteria:** Order lifecycle operates end-to-end; unit tests for intra-state (CGST+SGST) and inter-state (IGST) pass 100%; PDF invoices generate accurately; CA tax validation performed.

---

### Milestone 8: Launch & Production Verification
- **Scope:**
  - Automated test suite (unit, integration, and critical E2E purchasing flows).
  - Security audit (OWASP checks, RBAC verification, webhook secrets, cost data exclusion tests).
  - Cloudinary CDN media delivery & responsive image caching audit.
  - Verification of zero-downtime on-demand cache revalidation upon product publishing in production.
  - SEO optimization (dynamic sitemaps, OpenGraph metadata, structured Product JSON-LD).
  - Mobile performance & Core Web Vitals audit (LCP < 2.5s on 3:4 imagery).
  - Production deployment, payment smoke tests, backup verification, and runbook sign-off.
- **Exit Criteria:** Zero P0/P1 defects; production checklist and non-technical admin capability signed off by project owner.

---

## 3. Later Phase: Manufacturing ERP Expansion *(Post-Launch)*
*This phase is explicitly deferred until order volume and operational scaling justify it:*
- Raw-material catalogue (fabrics, thread, buttons, zippers, trims, packaging).
- Material supplier management, Purchase Orders (PO), and Material Goods Receipts.
- Raw-material inventory ledger with lot/roll tracking.
- Bill of Materials (BOM) per style/size and automated material requirement planning (MRP).
- Automated material consumption linked to production batch completion.
- Machine maintenance, workforce timekeeping, and payroll tracking.
