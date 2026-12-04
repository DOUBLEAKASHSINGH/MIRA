# MIRA — Project Functional Requirements & Journey Specification

> **Project:** MIRA — Contemporary Indian Fashion Platform (Manufacturer-Owned D2C)  
> **Stage:** Stage 0 — Project Planning & Architecture  
> **Business Model:** 100% Manufacturer-Owned D2C (Own Production, Zero Dropshipping)  
> **Brand Positioning:** Accessible Contemporary Fashion (Essentials ₹790–₹1,890, Core Contemporary ₹1,990–₹3,490, Elevated Capsule ₹3,490–₹5,490)  
> **Sizing:** Indian-Market Reference; Finished-Garment Measurements in `cm` (Storefront `cm / in` toggle)  
> **Catalogue Principle:** 100% Portal-Managed & Database-Driven (Zero Developer Dependency)

---

## 1. Executive Summary & Brand Mandate

MIRA is a direct-to-consumer (D2C) contemporary clothing brand founded and operated in India. MIRA designs, pattern-grades, cuts, stitches, finishes, inspects, and ships all apparel from its own operated manufacturing facility and finished-goods warehouse. 

MIRA is **not** a marketplace, multi-vendor platform, or supplier-fulfilled dropshipping store. MIRA maintains full end-to-end control over product design, textile quality, production batches, finished-goods inventory, brand storytelling, pricing, and customer post-purchase care.

---

## 2. Complete Functional Requirements

### 2.1 Customer-Facing Storefront
1. **Brand Discovery & Navigation:**
   - Multi-level navigation: Men, Women, New In, Collections/Edits, The Atelier (About MIRA).
   - Responsive mobile navigation drawer with touch-friendly accordion category exploration.
   - Announcement banner with configurable free-shipping benchmarks (e.g. *"Complimentary shipping on orders above ₹1,999"*).
2. **Product Catalogue & Browsing (PLP):**
   - 100% database-driven product listings.
   - Dynamic facet filtering: Category, Subcategory, Gender, Size (XS–XXL, 28–38), Colour (swatch-based), Fit (Regular, Slim, Relaxed, Oversized), Price Range, and In-Stock toggle.
   - Sorting options: Featured, Newest, Price: Low to High, Price: High to Low.
   - Pagination / Infinite scroll with URL query state persistence (`?category=shirts&size=M&sort=newest`).
   - Clean `3:4` portrait product cards with hover crossfade to secondary lookbook image, category tag, title, price, and colour swatches.
3. **Product Evaluation & Details (PDP):**
   - High-resolution `3:4` portrait image gallery hosted on Cloudinary CDN with pinch-to-zoom and full-screen lightbox.
   - Title, Category, Price in integer paise (displayed in INR e.g. `₹1,990`), MRP comparison price, tax-inclusive disclaimer.
   - Real-time colour swatch selector and size selector showing SKU-level availability badges (*"In Stock"*, *"Only 2 left"*, *"Sold Out"*).
   - **Product-Specific Size Guide Modal:**
     - Displays finished-garment measurements in centimetres (`cm`) with a one-click toggle to converted inches (`in`).
     - Includes a flat-garment measurement line diagram (chest, shoulder, length, sleeve, waist, etc.).
     - Explicit notice that measurements represent the finished flat-laid garment with intended ease, not body measurements.
   - Rich product storytelling tabs: Garment Silhouette & Fit, Fabric Composition & Weave, Care Instructions, and Shipping & Returns policy.
   - Indian PIN code delivery checker (queries `ShippingProvider` for serviceability & estimated delivery days).
   - Customer Reviews: Verified-buyer rating summary (1–5 stars) with customer review text and photo uploads.
   - Action buttons: Primary CTA `[ADD TO BAG]` and secondary `[SAVE TO WISHLIST ♡]`.
4. **Shopping Cart & Persistent Bag:**
   - Slide-over drawer and dedicated `/cart` page.
   - SKU preservation: maintains exact selected colour and size.
   - Quantity increments/decrements with real-time stock cap validation.
   - Coupon / Promo code application interface with instant server-side discount calculation.
   - Free shipping progress indicator (e.g. *"Add ₹509 more for complimentary shipping"*).
   - Dual session support: Guest cart stored via secure session token; automatically merged with customer account upon login/registration.
5. **Customer Checkout (Mobile-First):**
   - Single-column, distraction-free checkout flow.
   - Indian delivery address collection: Recipient Name, 10-digit Mobile Number, House/Building, Street/Locality, City, State (with GST state code mapping), and 6-digit PIN code.
   - Real-time courier rate quotation.
   - Dynamic GST breakdown (CGST + SGST for intra-state vs IGST for inter-state) calculated server-side from immutable tax rules.
   - Payment method selection:
     - **Razorpay:** UPI (Google Pay, PhonePe, Paytm), Credit/Debit Cards, Netbanking, Cred.
     - **Cash on Delivery (COD):** Available based on configurable PIN code and order value eligibility rules.
   - Order creation inside an atomic database transaction with conditional stock decrement.
6. **Customer Account Portal (`/account`):**
   - Order History with detailed status timeline and live courier tracking links.
   - Saved Address Book (add, edit, set default delivery address).
   - Wishlist management with one-click transfer to bag.
   - Profile management and password reset.

---

### 2.2 Admin Management Portal (Zero Developer Dependency)
1. **Zero-Code Product Management:**
   - Authorized administrators (`ADMIN` and `CATALOGUE_MANAGER`) can create, edit, draft, preview, publish, unpublish, and archive products entirely through UI forms without developer aid or redeployment.
   - **Basic Info & Storytelling:** Product Name, auto-generated editable URL slug, short description, full rich text description, key bulleted highlights, fabric composition, care instructions, fit label, gender/category classification, collection assignment, search tags, HSN code.
   - **Physical & Shipping Attributes:** Garment weight in grams, package dimensions (L x B x H in cm) for automated shipping quotes.
   - **SEO Metadata:** Custom SEO title and meta description for Google SERP optimization.
2. **Cloudinary Media Uploader:**
   - Drag-and-drop multi-image file uploader supporting JPEG, PNG, WEBP (up to 5MB).
   - Direct signed uploads to Cloudinary CDN (API secret stays securely on the server).
   - Live image previews, drag-and-drop sort reordering, primary 3:4 hero image radio toggle, image replacement, and accessible alt-text modal.
3. **Variant & SKU Matrix Generator:**
   - Select multiple colours (colour name + hex code) and sizes (XS–XXL, 28–38).
   - Automatically generates individual SKU codes (e.g. `MR-POP-OAT-M`).
   - Configure individual SKU selling price, optional MRP, barcode/EAN, and initial stock.
   - Toggle individual variants active/inactive.
4. **Sizing Administration:**
   - Select an existing size chart or build a custom product-specific measurement chart directly in the portal.
   - Enter finished garment dimensions in `cm` across measurement points (chest, shoulder, length, waist, etc.).
   - Define permissible manufacturing tolerances (e.g. ±0.75 cm).
5. **Publishing State Machine & On-Demand Revalidation:**
   - Lifecycle: `DRAFT` → Live Storefront `PREVIEW` → Validation Gate → `ACTIVE` (Published) / `ARCHIVED`.
   - Publishing invokes Next.js on-demand cache revalidation (`revalidateTag('catalogue')`, `revalidatePath('/products/[slug]')`). Changes reflect immediately on live PLP, PDP, and search pages without website redeployment.
6. **Category & Collection Management:**
   - Create and organize categories and subcategories with banner imagery, sort order, and active toggles.
   - Curate seasonal capsule collections (e.g. "Monsoon Linen Edit").
7. **Order & Fulfilment Console:**
   - View, search, and filter orders by status (`PENDING_PAYMENT`, `CONFIRMED`, `PROCESSING`, `PARTIALLY_FULFILLED`, `FULFILLED`, `DELIVERED`, `CANCELLED`).
   - Order detail view: customer contact, delivery address, ordered items, tax breakdown, payment transaction ID.
   - One-click shipment creation via `ShippingProvider` (generates AWB, courier allocation, printable shipping label PDF).
   - Add internal operational notes.
8. **Returns, Exchanges & Refunds:**
   - Review customer return/exchange requests with customer reason and uploaded defect photos.
   - Approve/reject requests; record physical inspection and restock disposition (`RESTOCK`, `QUARANTINE`, `SCRAP`).
   - Initiate full or partial refunds via Razorpay API or bank transfer.
   - Automatically generate GST Credit Notes linked to the original tax invoice.
9. **Business Analytics & Unit Economics:**
   - Admin-only financial dashboard reporting Net Revenue (excl. GST), Gross Margin (post-manufacturing costs), and Estimated Contribution Margin (post-shipping, packaging, and gateway fees).
   - Strictly isolated from customer APIs.

---

### 2.3 Manufacturing & Inventory Management (Lean v1 Scope)
1. **Lean Batch Tracking:**
   - Record `ProductionBatch` by SKU and production run: Batch number, Product, SKU, planned quantity, actual quantity completed, start date, completion date, and responsible production supervisor.
   - Track progress across simple own-facility stages: **Planned → Cutting → Stitching → Finishing → QC Pending → Completed**.
   - Retain immutable snapshots of the exact `PatternVersion` and `ProductSizeSpecification` version used for each batch.
2. **Quality Control (QC Gate):**
   - Mandatory inspection gate before garments become sellable.
   - `QualityInspection`: Record inspected quantity, accepted quantity, rejected quantity, and held/rework quantity.
   - `MeasurementInspection`: Physical check measuring finished garments against approved size chart dimensions and tolerances.
   - **Invariant:** Only QC-accepted garments trigger `FinishedGoodsMovement` receipts into sellable `FinishedGoodsInventory`. Uninspected or rejected garments are strictly excluded from storefront inventory.
3. **Finished-Goods Inventory Ledger:**
   - Single MIRA finished-goods warehouse location (`InventoryLocation`).
   - Stock tracked strictly at the SKU level (`product + colour + size`).
   - Availability formula: `Available = On Hand - Reserved - Held`.
   - Atomic reservation during checkout prevents overselling.
   - Full auditable movement history for receipts, reserves, dispatches, customer returns, restocks, and damages.

---

## 3. Customer Shopping Journey (End-to-End)

```text
1. DISCOVERY & LANDING
   Shopper arrives via homepage or collection link (e.g. /men, /women).
   Views editorial lookbook hero, capsule dual-splits, and curated arrivals.
   Notice: "Complimentary shipping on orders above ₹1,999".
            ↓
2. CATALOGUE BROWSING (PLP)
   Shopper navigates to Men's Shirts.
   Applies facet filters: Size "M", Colour "Warm Oat", Price "₹1,000 - ₹2,500".
   PLP updates instantly with URL query state persistence.
            ↓
3. PRODUCT EVALUATION (PDP)
   Shopper selects "Relaxed Poplin Shirt" (₹1,990).
   Inspects 3:4 portrait gallery with zoom.
   Clicks "[Size Guide]" modal: reviews finished chest (56.0 cm) and length (75.0 cm);
   toggles to inches (22.0 in / 29.5 in); checks flat-garment measuring guide.
   Enters delivery PIN code "110001": confirms 3-day express courier serviceability.
            ↓
4. SELECTION & CART ADDITION
   Selects Colour: "Warm Oat", Size: "M".
   Badge displays: "In Stock — 6 left".
   Clicks "[ADD TO BAG]" -> Slide-over cart opens showing item, size, and subtotal.
   Adds coupon code "MIRA10" -> 10% discount applied instantly.
            ↓
5. SECURE CHECKOUT
   Proceeds to /checkout.
   Enters delivery address (Full name, phone, address lines, PIN code, State: Maharashtra).
   Server calculates exact IGST (12%) and confirms free shipping.
   Selects Payment: Razorpay (Prepaid) or Cash on Delivery.
            ↓
6. PAYMENT & ATOMIC CONFIRMATION
   Razorpay modal opens -> Customer completes payment via UPI / Card.
   Server verifies HMAC signature, checks idempotency, atomically decrements SKU stock,
   and creates order with immutable tax & address snapshots.
   Resend triggers order confirmation email with tax invoice attached.
            ↓
7. POST-PURCHASE & FULFILMENT
   Customer tracks parcel timeline in /account/orders.
   Receives dispatch SMS/email with live courier tracking link.
   Package delivered -> Option to initiate 7-day return or exchange via portal.
```

---

## 4. Admin Operational Journey (End-to-End)

```text
1. NEW GARMENT CREATION & PUBLISHING
   Admin logs into /admin -> Navigates to Products -> Clicks "[New Product]".
   Fills Basic Info: Title "Relaxed Poplin Shirt", Short summary, Full story, Highlights.
   Uploads 4 photos to Cloudinary via drag-and-drop; drags Oat front shot to Position 1 (Primary).
   Generates Variants: Colours (Warm Oat, Charcoal) x Sizes (XS, S, M, L, XL) = 10 SKUs.
   Sets Price: ₹1,990 (MRP: ₹2,490).
   Selects Size Chart: "Women's Relaxed Shirt Chart v2" (finished cm values).
   Enters Shipping weight: 240g, Dimensions: 30x22x3 cm, HSN: 6205.
   Clicks "[SAVE DRAFT]" -> Reviews live PDP preview -> Clicks "[PUBLISH PRODUCT]".
   Server validates required fields, updates DB, purges cache tags -> Product live instantly on storefront!
            ↓
2. PRODUCTION LOGGING & QC RECEIPT
   Production supervisor opens /admin/production.
   Creates ProductionBatch #MB-26-041 for 50 units of Poplin Shirt (Warm Oat / M).
   Updates progress: Cutting -> Stitching -> Finishing -> QC Pending.
   QC Inspector inspects finished garments:
     - 48 units PASS measurement check within ±0.75 cm tolerance.
     - 2 units REJECTED for seam defect.
   Submits QC report -> 48 units automatically posted to FinishedGoodsInventory.
            ↓
3. ORDER FULFILMENT & DISPATCH
   Customer orders Poplin Shirt -> Order #MR-1042 appears in Admin Order Queue.
   Admin clicks "[Create Shipment]" -> Calls ShippingProvider (Shiprocket adapter).
   AWB generated, courier allocated, printable 4x6 thermal shipping label PDF downloaded.
   Package packed at MIRA warehouse, label affixed, handed to courier pickup.
   Fulfilment status automatically updates to "DISPATCHED".
            ↓
4. RETURNS, EXCHANGES & INVOICING
   Customer requests return -> Admin inspects returned parcel.
   Garment unworn -> Marked for RESTOCK -> Sellable inventory incremented by 1.
   Admin issues Razorpay refund -> System automatically issues GST Credit Note.
   Admin profitability console updates actual contribution margin.
```

---

## 5. Complete Website Sitemap

### 5.1 Customer Storefront Routes
```text
/                              (Homepage: Hero lookbook, categories, curated arrivals)
/men                           (Men's collection portal)
/women                         (Women's collection portal)
/collections                   (All seasonal capsule edits index)
/collections/[slug]            (Specific collection PLP e.g. /collections/monsoon-linen)
/categories/[slug]             (Category PLP e.g. /categories/shirts, /categories/trousers)
/products/[slug]               (Product Detail Page with 3:4 gallery, size guide, reviews)
/search                        (Keyword search results with facet filters)
/cart                          (Dedicated shopping cart page)
/checkout                      (Single-page distraction-free checkout)
/checkout/confirmation/[id]    (Post-purchase order confirmation & receipt)
/account                       (Customer account dashboard overview)
/account/profile               (Personal details & password update)
/account/addresses             (Saved Indian delivery address book)
/account/orders                (Order history with status timelines)
/account/orders/[id]           (Order detail, live tracking link, invoice PDF download)
/account/wishlist              (Saved customer wishlist items)
/about                         (The Atelier: MIRA brand craft & manufacturing story)
/policies/shipping             (Shipping & delivery policy)
/policies/returns              (7-day return & exchange guidelines)
/policies/privacy              (Privacy policy)
/policies/terms                (Terms of service)
```

### 5.2 Authentication Routes
```text
/auth/login                    (Customer email/password & Google OAuth login)
/auth/register                 (New customer registration)
/auth/forgot-password          (Password reset request)
/auth/reset-password/[token]   (Password reset execution)
/auth/admin-login              (Separate secure admin authentication portal)
```

### 5.3 Admin Management Portal Routes (`/admin`)
```text
/admin                         (Executive dashboard: revenue, orders, inventory alerts)
/admin/products                (Product list: search, filter by status, quick price/stock edit)
/admin/products/new            (5-step non-technical product builder)
/admin/products/[id]/edit      (Edit product details, images, variants, and SEO)
/admin/categories              (Category & subcategory hierarchy manager)
/admin/collections             (Capsule collection manager with hero banner upload)
/admin/sizing                  (Size standards, garment measurement points, size charts)
/admin/sizing/charts/new       (Interactive size chart builder with cm finished dimensions)
/admin/production              (Lean own-facility production batch manager)
/admin/production/new          (Create new production batch by SKU/run)
/admin/qc                      (Quality control inspection entry & measurement checks)
/admin/inventory               (SKU finished inventory ledger, stock adjustments, movements)
/admin/orders                  (Order management console: status filters, search)
/admin/orders/[id]             (Order details, parcel allocation, courier label generation)
/admin/returns                 (Return & exchange request approval console)
/admin/invoices                (Sequential GST tax invoices & credit notes)
/admin/profitability           (Unit economics: revenue, gross margin, contribution margin)
/admin/settings/tax            (Configurable seller GSTIN, registered address, tax slabs)
```

---

## 6. Sizing & Indian Market Architecture

MIRA eliminates sizing ambiguity through an India-specific, garment-specific measurement engine:
1. **Garment-Specific Points:** Different garments require different measurement points. Shirts track chest circumference, shoulder width, garment length, sleeve length, and collar. Trousers track waist, hip, front rise, inseam length, thigh, and leg opening. Dresses track bust, waist, hip, and length.
2. **Finished Dimensions Over Body Dimensions:** The primary database values store finished flat-laid garment dimensions in centimetres (`cm`). Shoppers can measure their favorite existing garment laid flat to guarantee an exact fit.
3. **Storefront Unit Toggle:** The PDP size guide modal provides a one-click toggle to display converted inches (`in`), preserving both technical precision and shopper familiarity.
4. **Intended Ease Communication:** Every size spec indicates intended fit ease (`REGULAR`, `SLIM`, `RELAXED`, `OVERSIZED`) so shoppers understand whether the garment is tailored close to the body or cut with intentional drape.

---

## 7. Accessible Tiered Pricing Structure

MIRA balances elevated contemporary aesthetics with genuine affordability across three distinct pricing tiers:

| Tier | Price Range | Example Garments | Purpose |
|---|---|---|---|
| **1. Accessible Essentials** | **₹790 – ₹1,890** | Premium cotton pocket tees (₹890), everyday tees (₹790), knit polos (₹1,490), ribbed tops (₹790) | High-volume entry point; all launch sample basics priced below ₹2,000 |
| **2. Core Contemporary** | **₹1,990 – ₹3,490** | Relaxed poplin shirts (₹1,990), Oxford shirts (₹2,490), linen chinos (₹2,990), pleat trousers (₹3,490) | The brand's signature aesthetic and staple separates |
| **3. Elevated Capsule & Sets** | **₹3,490 – ₹5,490** | Structured overshirts (₹4,290), artisan co-ords (₹4,890), tailored blazers / outerwear (₹5,490) | Elevated craftsmanship anchors; special occasion pieces |

*Monetary Storage Rule:* All prices are stored as signed `BIGINT` integer paise (`₹1,990` = `199000`). Floating-point arithmetic is strictly forbidden.
