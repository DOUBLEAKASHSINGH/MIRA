# MIRA — System & Domain Architecture

> **Business Model:** Manufacturer-Owned, Single-Brand Contemporary Indian Fashion D2C  
> **Architecture Style:** Modular Monolith (Next.js App Router + TypeScript + PostgreSQL + Prisma)  
> **Brand Positioning:** Accessible Contemporary Fashion ("customers feel the elevated brand aesthetic while staying genuinely affordable")  
> **Pricing Spectrum:** Tiered from accessible entry essentials (₹790–₹1,890) through core contemporary separates (₹1,990–₹3,490) and elevated capsule pieces (₹3,490–₹5,490)  
> **Sizing:** Indian-Market Reference; Finished-Garment Measurements Primary (Internal Unit: `cm`)  
> **Catalogue Operations:** 100% Portal-Managed & Database-Driven (Zero Developer Dependency, Instant On-Demand Cache Revalidation)

---

## 1. Business Boundary & System Structure

MIRA is a **manufacturer-owned, single-brand fashion D2C business**. MIRA designs, cuts, stitches, finishes, inspects, and sells its own contemporary garments through its dedicated online storefront.

### 1.1 Complete Removal of Supplier Dropshipping
- **Zero Supplier Fulfilment:** MIRA does **not** operate a marketplace, multi-vendor portal, dropshipping model, or supplier-fulfilled catalog. Customer orders are dispatched solely by MIRA from its own finished-goods inventory.
- **Suppliers as Input Vendors Only:** External suppliers are vendors of raw materials and trims (fabric, yarn, buttons, zippers, thread, labels, packaging). They do not own catalog items, receive customer orders, or ship to customers. (Detailed procurement/material ledgers are documented as a future-phase internal module).
- **MIRA-Owned Fulfilment:** Customer orders are packed at MIRA's finished-goods warehouse and dispatched via integrated logistics partners (e.g. Shiprocket) using MIRA's pickup credentials.

### 1.2 Modular Monolith Organization
MIRA is implemented as a cohesive modular monolith. Domain boundaries live in isolated modules under `src/lib/<domain>/` with strict data contracts:

```text
+-------------------------------------------------------------------------+
|                        Next.js App Router (UI & API)                    |
|  +------------------------------+  +----------------------------------+ |
|  | Storefront (Public / Auth)   |  | Admin Portal (Server RBAC)       | |
|  | Home, PLP, PDP, Size Guide,  |  | Catalogue CMS, Sizing Builder,   | |
|  | Cart, Checkout, Account, Bag |  | Media Uploader, Batches, QC,     | |
|  | (100% Dynamic DB-Driven)     |  | Inventory, Orders, Tax, Ops      | |
|  +--------------+---------------+  +----------------+-----------------+ |
+-----------------|-----------------------------------|-------------------+
                  |                                   |
+-----------------v-----------------------------------v-------------------+
|                         Domain Modules (src/lib/)                       |
|                                                                         |
|  [catalogue]       [sizing]             [manufacturing]                 |
|   - Products CRUD   - Indian standards   - Production batches (v1 lean) |
|   - Variant SKUs    - Finished specs cm  - Cutting/Stitching/Finishing  |
|   - Cloudinary sync - Tolerances & fits  - Cost records (materials/lab) |
|   - Cache revalid.  - Custom charts      - Quality inspection gate      |
|                                                                         |
|  [inventory]       [cart-checkout]      [orders-fulfil]                 |
|   - Finished stock  - Server totals      - Order lifecycle              |
|   - Atomic reserve  - Coupons & promos   - Parcel groups & items        |
|   - Auditable moves - Guest cart merge   - Returns & exchanges          |
|                                                                         |
|  [shipping]        [tax-invoicing]      [payments]                      |
|   - ShippingProvider- Dynamic CGST/SGST  - Razorpay adapter             |
|   - MockProvider    - Sequential invoice - COD validator                |
|   - ShiprocketAdapt - PDF Invoices/Notes - Webhook idempotency          |
|                                                                         |
|  [operations] (ADMIN-ONLY — STRICTLY EXCLUDED FROM STOREFRONT APIS)    |
|   - OrderCostLedger  - Unit margins  - Manufacturing cost analytics    |
+------------------------------------+------------------------------------+
                  |                                   |
                  v                                   v
        +-------------------+              +---------------------+
        |    PostgreSQL     |              | Managed Media CDN   |
        |   (Prisma ORM)    |              | (Cloudinary Storage)|
        +-------------------+              +---------------------+
```

---

## 2. Product, SKU & Accessible Tiered Pricing Architecture

### 2.1 Variant & SKU Model
- **Product:** Represents a design/style in the catalogue (e.g., "Relaxed Poplin Shirt", "Wide Pleat Trouser").
- **ProductVariant:** The purchasable SKU, uniquely identified by `(productId, colour, sizeId)`. Each SKU holds its own `skuCode`, barcode, price in integer paise, and finished-goods stock record.
- Stock availability and pricing are strictly variant-level invariants.

### 2.2 Tiered Pricing Strategy
MIRA positions itself as an **accessible contemporary brand** ("customers feel the elevated brand aesthetic while staying genuinely affordable"). The pricing architecture deliberately avoids artificial price ceilings while maintaining accessible entry points:

| Tier | Price Range (INR) | Product Types | Purpose |
|---|---|---|---|
| **Tier 1: Accessible Essentials** | ₹790 – ₹1,890 | Premium cotton tees, knit polos, basic tops, lounge shorts | Low-barrier customer acquisition; high-frequency repeat purchase |
| **Tier 2: Core Contemporary** | ₹1,990 – ₹3,490 | Tailored linen shirts, poplin relaxed shirts, pleated trousers, everyday midi dresses | Brand identity core; refined cuts in durable textiles |
| **Tier 3: Elevated Capsule & Occasion** | ₹3,490 – ₹5,490 | Structured blazers, trench outerwear, artisan co-ord sets, formal evening dresses | Aspirational brand anchor; showcases elevated craftsmanship |

*Rule:* Both entry-level and elevated price points are retained across documentation, mock catalogs, and seed data. All launch sample products for basic essentials remain below ₹2,000.

---

## 3. Fully Portal-Managed Catalogue & Publishing Architecture

### 3.1 Zero Developer Dependency Principle
Once MIRA is deployed, **no developer intervention or code changes are required to add, edit, update, preview, publish, or archive products**. Any authorised administrator (even with zero technical knowledge) can manage the full product lifecycle via the Admin Portal UI.

### 3.2 Product Lifecycle State Machine
Every product transitions through explicit, validated states:
```text
[ NEW PRODUCT ]
       ↓
    [ DRAFT ]  ← Admin saves basic info, attributes, size specs, tags
       ↓
  [ MEDIA & SKUS ] ← Admin uploads Cloudinary images, creates colour/size variants
       ↓
   [ PREVIEW ] ← Admin previews high-fidelity PDP before publishing
       ↓
  (Validation Check: Name, Descriptions, ≥1 Image, ≥1 Active SKU with price)
       ↓
    [ ACTIVE / PUBLISHED ] ← Instantly live on storefront (Triggers Cache Revalidation)
       ↓
   [ ARCHIVED / UNPUBLISHED ] ← Hidden from storefront PLPs & search; historical order links preserved
```

### 3.3 Dynamic Storefront Rendering & On-Demand Cache Revalidation
- **100% Database-Driven:** Product listings, categories, search results, and detail pages render dynamically from PostgreSQL via Prisma queries. No product data is ever hardcoded in frontend React components.
- **On-Demand Cache Revalidation:** The storefront leverages Next.js App Router incremental caching with cache tags:
  - Cache tags: `catalogue`, `collection-${slug}`, `category-${slug}`, `product-${slug}`.
  - When an admin updates or publishes a product in the portal, the server mutation calls:
    ```ts
    revalidateTag('catalogue');
    revalidateTag(`product-${product.slug}`);
    revalidatePath('/products/[slug]', 'page');
    revalidatePath('/collections/[slug]', 'page');
    ```
  - **Zero Redeployment:** Published updates appear on customer-facing PLP, PDP, and search pages immediately without triggering a CI/CD build or redeploying the site.

### 3.4 Managed Image Architecture (Cloudinary)
- **Direct Signed Uploads:** Images are uploaded directly from the Admin Portal to Cloudinary via secure signed upload tickets generated by the server.
- **Storage Contract:** Binary image data is **never stored in PostgreSQL**. The database stores:
  - Cloudinary `publicId` (for transformations and deletions)
  - CDN `url` and `secureUrl`
  - Dimensions (`width`, `height`), format (`webp`, `jpg`), file size in bytes
  - `altText` (accessible image descriptions)
  - `colour` (optional variant association)
  - `sortOrder` (drag-and-drop ordering)
  - `isPrimary` (flag identifying the main 3:4 hero image)
- **Image Validation:** Client and server-side checks restrict uploads to JPEG, PNG, and WEBP formats, max 5MB file size, and recommend a 3:4 portrait aspect ratio (min 1200x1600px).

### 3.5 Comprehensive Product Attributes Managed via Portal
The portal provides structured inputs for:
- **Core Info:** Title, auto-slug (editable), short summary, full editorial description.
- **Storytelling:** Product highlights (bullet points), fabric composition, care instructions, fit notes.
- **Physical & Shipping Attributes:** Garment weight in grams, package dimensions (L x B x H in cm) for real-time shipping rate quotes via `ShippingProvider`.
- **Search & SEO:** HSN/tax code, search tags/keywords, custom SEO Title, and Meta Description.
- **Variant Matrix:** Colour name, hex swatch code, size picker, SKU auto-generation, barcode/EAN, selling price, and compare-at MRP.

---

## 4. Indian-Market Sizing & Finished-Garment Measurement Engine

### 4.1 Domain Invariants
- **Indian Market Standards:** Sizing labels and proportions are tailored specifically for Indian body shapes and garment preferences.
- **Finished-Garment Measurements:** The primary database values store the **actual measured dimensions of the stitched garment laid flat**, recorded in **centimetres (`cm`)** with decimal precision.
- **Customer UI Presentation:** The PDP size guide renders finished-garment dimensions in `cm`, with a one-click toggle to converted inches (`in`).
- **Garment-Specific Points:** Different garment categories have tailored measurement points:
  - *Shirts / Tops:* Chest circumference, shoulder width, garment length, sleeve length, collar.
  - *Trousers / Bottoms:* Waist, hip circumference, front rise, inseam length, thigh, leg opening.
  - *Dresses / Co-ords:* Bust, waist, hip, total garment length, shoulder.
- **Portal Size Chart Management:** Admins can select an existing size chart or build a custom product-specific chart directly in the portal without writing code.
- **Three-Tier Separation:**
  1. *Body Measurement:* Estimated customer body dimensions (provided for fit guidance).
  2. *Finished-Garment Measurement:* The physical stitched dimensions (the authoritative database record).
  3. *Ease Allowance:* The design allowance between body and garment across fits (`REGULAR`, `SLIM`, `RELAXED`, `OVERSIZED`).
- **Tolerances:** Every approved specification defines allowable manufacturing deviations via `MeasurementTolerance` (e.g. ±0.75 cm on chest, ±0.5 cm on length).

---

## 5. Lean Own-Facility Manufacturing & Quality Control (v1 Scope)

### 5.1 Production Workflow
```text
Garment Design & Tech Pack (Portal)
       ↓
Approved PatternVersion & ProductSizeSpecification
       ↓
Production Batch opened for SKU (Size + Colour)
       ↓
Cutting → Stitching → Finishing (Internal Facility)
       ↓
Quality Inspection & Measurement Inspection
       ↓
[Passes Inspection & Tolerances?]
    ├── YES → Accepted Qty posted to FinishedGoodsInventory (Sellable)
    └── NO  → Held for Rework / Quarantine / Scrap (Not Sellable)
```

### 5.2 Lean v1 Boundaries
- **Single Facility:** Modeled as one MIRA production and dispatch location (`InventoryLocation`).
- **Batch Tracking:** `ProductionBatch` records planned quantity, actual completed quantity, dates, and stage progress (`PLANNED` → `CUTTING` → `STITCHING` → `FINISHING` → `QC_PENDING` → `COMPLETED`).
- **Quality Control Gate:** Strict invariant: **garments cannot be sold until inspected and accepted**. `QualityInspection` records accepted, rejected, and held quantities. `MeasurementInspection` verifies finished-garment measurements against approved tolerances.
- **Manual Cost Allocation:** Batch cost records (`ProductionCostRecord`) capture material, direct labour, and overhead costs manually as actuals or estimates, without building a full ERP or payroll system in v1.
- **Deferred ERP Modules:** Raw-material supplier procurement, automated BOM consumption, machine scheduling, workforce timekeeping, and detailed WIP accounting are deferred to a later approved phase.

---

## 6. Shipping Abstraction Architecture

### 6.1 Provider Independence
Core order management, checkout, and returns **interact strictly with the `ShippingProvider` interface** (`src/lib/shipping/provider.ts`). Shiprocket payloads, authentication, and status codes are fully encapsulated inside `ShiprocketAdapter`. MIRA is always the shipper of record.

### 6.2 TypeScript Provider Contract

```ts
// src/lib/shipping/types.ts

export interface AddressInput {
  name: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  stateSubdivisionCode: string; // ISO 3166-2 e.g. "IN-DL", "IN-MH"
  gstStateCode: string;         // 2-digit string e.g. "07", "27"
  postalCode: string;
  countryCode: "IN";
}

export interface ParcelDimensions {
  weightGrams: number;
  lengthCm: number;
  breadthCm: number;
  heightCm: number;
}

export interface ServiceabilityRequest {
  pickupPostalCode: string;
  deliveryPostalCode: string;
  paymentMode: "PREPAID" | "COD";
  weightGrams: number;
}

export interface ServiceabilityResult {
  serviceable: boolean;
  estimatedDaysMin?: number;
  estimatedDaysMax?: number;
  codSupported: boolean;
  courierOptions: Array<{
    courierCode: string;
    courierName: string;
    ratePaise: bigint;
    estimatedDeliveryDays: number;
  }>;
}

export interface RateQuoteRequest {
  pickupPostalCode: string;
  deliveryPostalCode: string;
  parcel: ParcelDimensions;
  declaredValuePaise: bigint;
  paymentMode: "PREPAID" | "COD";
}

export interface RateQuote {
  courierCode: string;
  courierName: string;
  freightPaise: bigint;
  codChargePaise: bigint;
  totalRatePaise: bigint;
  estimatedDays: number;
}

export interface CreateShipmentRequest {
  fulfilmentGroupId: string;
  orderNumber: string;
  pickupAddress: AddressInput;
  deliveryAddress: AddressInput;
  parcel: ParcelDimensions;
  items: Array<{
    skuCode: string;
    name: string;
    quantity: number;
    unitPricePaise: bigint;
    hsnCode: string;
  }>;
  paymentMode: "PREPAID" | "COD";
  collectableAmountPaise: bigint; // 0 for PREPAID
  preferredCourierCode?: string;
}

export type NormalizedShipmentStatus =
  | "CREATED"
  | "PICKUP_SCHEDULED"
  | "IN_TRANSIT"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "RTO_INITIATED"
  | "RTO_DELIVERED"
  | "CANCELLED"
  | "EXCEPTION";

export interface CreateShipmentResult {
  providerName: string;
  providerShipmentId: string;
  providerOrderId?: string;
  awbCode: string;
  courierName: string;
  status: NormalizedShipmentStatus;
  rawMetadata?: Record<string, unknown>;
}

export interface LabelResult {
  labelUrl: string;
  mimeType: "application/pdf";
  expiresAt?: Date;
}

export interface TrackingResult {
  awbCode: string;
  currentStatus: NormalizedShipmentStatus;
  estimatedDeliveryDate?: Date;
  trackingUrl?: string;
  events: Array<{
    timestamp: Date;
    status: NormalizedShipmentStatus;
    location?: string;
    description: string;
  }>;
}

export interface WebhookVerificationResult {
  verified: boolean;
  externalEventId?: string;
  awbCode?: string;
  providerShipmentId?: string;
  normalizedStatus?: NormalizedShipmentStatus;
  eventTimestamp?: Date;
  description?: string;
}

export interface ShippingProvider {
  readonly providerKey: string;
  checkServiceability(req: ServiceabilityRequest): Promise<ServiceabilityResult>;
  calculateRates(req: RateQuoteRequest): Promise<RateQuote[]>;
  createShipment(req: CreateShipmentRequest): Promise<CreateShipmentResult>;
  generateLabel(providerShipmentId: string): Promise<LabelResult>;
  getTracking(awbOrShipmentId: string): Promise<TrackingResult>;
  cancelShipment(providerShipmentId: string, reason?: string): Promise<{ cancelled: boolean }>;
  verifyWebhook(headers: Headers, rawBody: string): Promise<WebhookVerificationResult>;
}
```

---

## 7. GST & Invoicing Architecture

> **Provisional Notice:** All tax rules, HSN codes, invoice layouts, and credit notes must be reviewed and signed off by a qualified Indian Chartered Accountant / tax professional before production launch.

### 7.1 Clean Separation of Concerns
- `src/lib/tax/`: Pure tax determination and calculation service. Evaluates seller registration, customer delivery state, HSN classifications, thresholds, and discounts.
- `src/lib/invoicing/`: Manages transaction-safe sequential invoice numbering, immutable invoice persistence, and PDF tax invoice/credit note generation.

### 7.2 Decimal-Safe Arithmetic & Storage
- Stored as signed `BIGINT` integer paise.
- Intermediate tax calculations and GST splits use `decimal.js`.
- Intra-state orders (`sellerState === deliveryState`): Equal 50/50 split between **CGST** and **SGST** with half-up paise allocation.
- Inter-state orders (`sellerState !== deliveryState`): 100% **IGST**.
- Immutable snapshots stored in `OrderTaxSnapshot` and `OrderTaxLineSnapshot` ensure historical orders and invoices are completely immune to future tax slab edits.

---

## 8. Business Operations & Profitability Module

### 8.1 Strict Access Control
- Resides exclusively under `src/lib/operations/` and `/admin/profitability`.
- Storefront queries explicitly omit manufacturing costs, labour, overhead, packaging, gateway fees, and margins.

### 8.2 Unit Economics Ledger
Every completed order maintains an `OrderCostLedger`:
- **Net Revenue (Excl. Tax):** `Gross Item Sales - Discounts - Refunds (excl. tax)`
- **Gross Margin:** `Net Revenue - Manufacturing Cost Snapshot (material + labour + overhead)`
- **Estimated Contribution Margin:** `Gross Margin - Actual Shipping - Packaging - Payment Gateway Fees`
- Clearly labels estimated vs. actual figures; never fabricates synthetic numbers.

---

## 9. Lifecycle State Machines & Recovery Scenarios

| Domain | Normal Progression | Failure & Recovery Handling |
|---|---|---|
| **Product** | `DRAFT` → `PREVIEW` → `ACTIVE` | `ARCHIVED`. Storefront cache tag invalidated on transition. |
| **Order** | `PENDING_PAYMENT` → `CONFIRMED` → `PROCESSING` → `PARTIALLY_FULFILLED` → `FULFILLED` → `DELIVERED` | `CANCELLED`, `PARTIALLY_CANCELLED`, `PAYMENT_REVIEW`. Interrupted payment reconciliation safely confirms order without duplicate charge. |
| **Payment** | `CREATED` → `AUTHORIZED` → `CAPTURED` | `FAILED`, `EXPIRED`, `PARTIALLY_REFUNDED`, `REFUNDED`. Stock released immediately upon payment failure/expiry. |
| **Fulfilment** | `PENDING` → `PACKED` → `DISPATCHED` → `DELIVERED` | `PARTIALLY_DELIVERED`, `CANCELLED`, `RTO`. Multiple parcels track independently. |
| **Shipment** | `CREATED` → `IN_TRANSIT` → `OUT_FOR_DELIVERY` → `DELIVERED` | `EXCEPTION`, `RTO_INITIATED`, `RTO_DELIVERED`. Webhook events deduplicated via `WebhookEvent`. |
| **Return** | `REQUESTED` → `APPROVED` → `RECEIVED` → `INSPECTED` → `COMPLETED` | `REJECTED`, `CANCELLED`. Restocking to sellable inventory happens only after physical QC inspection. |
| **Exchange** | `REQUESTED` → `APPROVED` → `RETURN_RECEIVED` → `REPLACEMENT_ORDER_CREATED` | Replacement garment fulfilled via a linked replacement order; original SKU snapshot remains intact. |
| **Refund** | `PENDING` → `PROCESSED` | `FAILED`. Supports partial refunds; total refund sum cannot exceed collected amount. |

---

## 10. Key Technical Decisions

| Area | Choice | Rationale |
|---|---|---|
| **Architecture** | Next.js Modular Monolith | Cohesive deployable, fast iteration, clean internal module boundaries |
| **Catalogue Management** | Full Admin Portal CRUD + On-Demand Cache Revalidation | 100% zero-code catalogue independence for non-technical admins; instant storefront updates without redeployments |
| **Media Storage** | Cloudinary Managed Storage | Offloads binary blob storage from PostgreSQL; delivers responsive, optimized 3:4 portrait images on global CDN |
| **Database & ORM** | PostgreSQL + Prisma | ACID transactions, row locking for stock reservation & invoice sequences |
| **Money Representation** | Signed `BIGINT` integer paise | Eliminates floating-point rounding errors across prices and GST splits |
| **Shipping** | Provider Interface (`ShippingProvider`) | Isolates core orders from third-party courier SDKs (Shiprocket) |
| **Tax Invoicing** | Dynamic Engine + Snapshots | Configurable Indian GST compliance with immutable historical audit snapshots |
| **Security & RBAC** | Server-side role verification (`ADMIN`, `CATALOGUE_MANAGER`) | Protects sensitive operations and prevents leaking internal costs to customers |
