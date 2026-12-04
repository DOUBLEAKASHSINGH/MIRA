# MIRA — UI/UX Design & Wireframe Specification

> **Aesthetic Direction:** Minimalist Quiet Luxury for Accessible Contemporary Fashion  
> **Brand Positioning:** Accessible Contemporary Indian Apparel ("customers feel the elevated brand aesthetic while staying genuinely affordable")  
> **Pricing Spectrum:** Tiered from accessible entry essentials (₹790–₹1,890) through core contemporary separates (₹1,990–₹3,490) and elevated capsule pieces (₹3,490–₹5,490)  
> **Sizing:** Indian-Market Reference; Product-Specific Finished-Garment Measurements (Internal Unit: `cm`, with `cm / in` display toggle)  
> **Catalogue Operations:** 100% Portal-Managed & Database-Driven (Full Admin CRUD, Cloudinary Media Uploader, On-Demand Cache Revalidation)  
> **Manufacturing & Dispatch:** 100% MIRA-Owned Facility & Fulfilment (Zero Supplier Dropshipping)

---

## 1. Brand Identity & Design Tokens

### 1.1 Colour Palette

| Token | Hex | Usage |
|---|---|---|
| `--bg-canvas` | `#F7F5F0` | Warm alabaster / bone canvas backdrop |
| `--bg-surface` | `#EFECE6` | Subtle garment backdrop, drawer surfaces, filter chips |
| `--bg-elevated` | `#FFFFFF` | Modal dialogs, size guides, checkout cards, admin form cards |
| `--ink-primary` | `#181816` | Headlines, primary text, high-contrast buttons |
| `--ink-secondary` | `#5C5852` | Editorial copy, garment details, specifications |
| `--ink-muted` | `#8E887E` | Captions, disabled states, input borders, placeholders |
| `--border-hairline` | `#DDD8CE` | 1px architectural dividers and clean card borders |
| `--accent-bronze` | `#8C5E3C` | Subtle brand warm highlights and focus rings |
| `--status-success` | `#2F5D46` | "In Stock", "Published", "QC Passed" badges |
| `--status-warning` | `#9A6B2F` | "Draft", "Low Stock", pending inspection badges |
| `--status-danger` | `#9E3A33` | "Sold Out", "Archived", validation alerts |

### 1.2 Typography System
- **Display & Collection Headings:** `Cormorant Garamond` (or `Instrument Serif`), weight `400` / `500`, tight tracking (`-0.02em`), used for capsule hero titles and brand marks.
- **UI, Body, Pricing & Garment Specs:** `Plus Jakarta Sans` (or `Inter`), with `tabular-nums` enabled for all INR prices (`₹1,290`, `₹3,490`), measurement values (`54.5 cm`), and SKU codes.
- **Type Scale:**
  - `Display XL` (Editorial Hero): `48px / 1.05` desktop, `32px / 1.1` mobile
  - `H1` (Collection / PDP Title): `28px / 1.2` desktop, `22px / 1.25` mobile
  - `H2` (Section Subhead): `20px / 1.3`, uppercase letter-spaced `0.08em`
  - `Body`: `14px / 1.6`
  - `Caption / Tech Spec`: `12px / 1.4`, uppercase letter-spaced `0.06em`

### 1.3 Layout, Image Ratios & Component Rules
- **Container Max Width:** `1440px` with `40px` desktop gutters and `16px` mobile gutters.
- **Image Ratios:**
  - Product Cards & PDP Gallery: **`3:4` portrait** with soft neutral `#EFECE6` backdrop.
  - Editorial Lookbook Banners: **`16:9`** desktop / **`4:5`** mobile portrait.
- **Button Styles:**
  - Sharp architectural corners (`rounded-none` or subtle `2px` radius).
  - Primary CTA: Solid `#181816` fill, `#F7F5F0` text, uppercase letter-spaced (`ADD TO BAG`, `PUBLISH PRODUCT`).
  - Secondary CTA: Transparent fill, `1px solid #181816`, `#181816` text.
- **Product Card Architecture:**
  - `3:4` photo with smooth hover crossfade to secondary lookbook or detail shot.
  - Category / Fit tag in `12px` muted uppercase (e.g. `RELAXED FIT LINEN`).
  - Garment Title in `14px` primary ink.
  - Price in `14px tabular-nums` (e.g., `₹1,290` or `₹3,490`).
  - Circular `10px` colour swatches showing available variant colours.
- **Responsive Breakpoints:** `sm: 640px` (2-col grid), `md: 768px` (3-col grid), `lg: 1024px` (4-col grid), `xl: 1280px+`.

---

## 2. Accessible Tiered Pricing UX

MIRA presents a coherent, accessible luxury feel across three deliberate price tiers:
1. **Accessible Essentials (₹790 – ₹1,890):** Prominently featured for accessible entry, impulse adds, and capsule foundations. All sample launch products for everyday essentials remain below ₹2,000.
2. **Core Contemporary (₹1,990 – ₹3,490):** The centerpiece of the brand, offering tailored cuts in premium poplin, textured linen, and pleat twills.
3. **Elevated Capsule (₹3,490 – ₹5,490):** Highlighted in lookbook banners for statement blazers, heavy outerwear, and artisan co-ord sets.

*Free Shipping Threshold:* Clearly communicated at an accessible benchmark (e.g., **"Complimentary shipping on orders above ₹1,999"**).

---

## 3. Product-Specific Size Guide UX

Every PDP features an interactive **Product-Specific Size Guide Modal**:
- **Garment-Specific Points:** Displays only the measurement points relevant to the garment (e.g. Chest, Shoulder, Length, Sleeve for Shirts; Waist, Hip, Inseam for Trousers).
- **Finished-Garment Measurements:** Explicitly indicates: *"These dimensions represent the finished garment laid flat, not body measurements."*
- **Unit Toggle:** Instant switch between **`cm`** (default) and **`in`**.
- **Illustrated Measuring Guide:** Line illustration demonstrating where to place the measuring tape on a flat-laid garment.
- **Fit Context:** Highlights whether the cut is `REGULAR`, `SLIM`, `RELAXED`, or `OVERSIZED`, with recommended ease guidance.
- **Portal Management:** Non-technical administrators can attach an existing size chart or enter garment-specific dimensions in `cm` directly within the Admin Portal without writing code.

---

## 4. Core Wireframes (9 Screens)

### 4.1 Homepage Wireframe (Desktop 1440px)

```text
+-----------------------------------------------------------------------+
| [ANNOUNCEMENT BAR: Complimentary shipping on orders above ₹1,999]     |
+-----------------------------------------------------------------------+
| WOMEN   MEN   NEW IN   ABOUT MIRA         M I R A       SEARCH   BAG(2)|
+-----------------------------------------------------------------------+
|                                                                       |
|                     [ FULL-BLEED EDITORIAL HERO ]                     |
|                   (4:5 Mobile / 16:9 Desktop Lookbook)                |
|                                                                       |
|             "CONTEMPORARY TAILORING FOR EVERYDAY WEAR"                |
|           Refined cuts crafted in durable natural weaves.             |
|                                                                       |
|                 [ SHOP WOMEN ]       [ SHOP MEN ]                     |
|                                                                       |
+-----------------------------------------------------------------------+
|  DUAL CAPSULE SPLIT (50% / 50%)                                       |
|  +-------------------------------+  +-------------------------------+ |
|  | [4:5 Portrait]                |  | [4:5 Portrait]                | |
|  | Women's Everyday Tailoring    |  | Men's Relaxed Separates       | |
|  | Starting at ₹1,290 ->         |  | Starting at ₹790 ->           | |
|  +-------------------------------+  +-------------------------------+ |
+-----------------------------------------------------------------------+
|  CURATED ARRIVALS (Tiered Pricing Spectrum)             View All ->   |
|  +-------------+  +-------------+  +-------------+  +-------------+   |
|  | [3:4 Image] |  | [3:4 Image] |  | [3:4 Image] |  | [3:4 Image] |   |
|  | Everyday    |  | Relaxed Pop-|  | Pleated     |  | Artisan     |   |
|  | Cotton Tee  |  | lin Shirt   |  | Trouser     |  | Co-ord Set  |   |
|  | ₹790        |  | ₹1,990      |  | ₹3,490      |  | ₹4,890      |   |
|  | (•) (•) (•) |  | (•) (•)     |  | (•) (•)     |  | (•)         |   |
|  +-------------+  +-------------+  +-------------+  +-------------+   |
+-----------------------------------------------------------------------+
|  OUR ATELIER & CRAFT                                                  |
|  "Designed, patterned, stitched and finished in our own facility."    |
+-----------------------------------------------------------------------+
|  FOOTER (4 Minimal Columns)                                           |
|  Shop         | Client Care     | The Atelier     | Stay Connected    |
|  Women / Men  | Shipping & GST  | Quality & Craft | [Email] [Join]    |
+-----------------------------------------------------------------------+
```

---

### 4.2 Men's Collection Wireframe (PLP)

```text
+-----------------------------------------------------------------------+
| HEADER (Sticky Minimal Navigation Bar)                                |
+-----------------------------------------------------------------------+
| Home / Men                                                            |
| MEN'S COLLECTION                                                      |
| Considered essentials and relaxed tailoring in breathable textiles.   |
+-----------------------------------------------------------------------+
| [ All ]  [ T-Shirts ]  [ Shirts ]  [ Trousers ]  [ Jackets & Sets ]   |
+-----------------------------------------------------------------------+
| FILTER: Category v  Size v  Colour v  Price Range v  | Sort: Featured |
| 28 Styles (Dynamically rendered from PostgreSQL)                      |
+-----------------------------------------------------------------------+
| +-------------+  +-------------+  +-------------+  +-------------+    |
| | [3:4 Image] |  | [3:4 Image] |  | [3:4 Image] |  | [3:4 Image] |    |
| | Heavyweight |  | Boxy Poplin |  | Relaxed     |  | Structured  |    |
| | Pocket Tee  |  | Shirt       |  | Linen Chino |  | Overshirt   |    |
| | ₹890        |  | ₹1,990      |  | ₹2,990      |  | ₹4,290      |    |
| | (•)(•)(•)   |  | (•)(•)      |  | (•)(•)      |  | (•)(•)      |    |
| +-------------+  +-------------+  +-------------+  +-------------+    |
| +-------------+  +-------------+  +-------------+  +-------------+    |
| | [3:4 Image] |  | [3:4 Image] |  | [3:4 Image] |  | [3:4 Image] |    |
| | Knit Polo   |  | Everyday    |  | Wide Pleat  |  | Tailored    |    |
| | Shirt       |  | Oxford Shirt|  | Trouser     |  | Blazer      |    |
| | ₹1,490      |  | ₹2,490      |  | ₹3,490      |  | ₹5,490      |    |
| | (•)(•)      |  | (•)(•)(•)   |  | (•)(•)      |  | (•)         |    |
| +-------------+  +-------------+  +-------------+  +-------------+    |
+-----------------------------------------------------------------------+
```

---

### 4.3 Women's Collection Wireframe (PLP)

```text
+-----------------------------------------------------------------------+
| HEADER (Sticky Minimal Navigation Bar)                                |
+-----------------------------------------------------------------------+
| +-------------------------------------------------------------------+ |
| | [SUBTLE LOOKBOOK HEADER — Warm Stone Overlay]                     | |
| | WOMEN'S COLLECTION — Architectural silhouettes & effortless ease  | |
| +-------------------------------------------------------------------+ |
+-----------------------------------------------------------------------+
| [ All ]  [ Tops & Tees ]  [ Shirts ]  [ Dresses ]  [ Trousers & Sets ]|
+-----------------------------------------------------------------------+
| FILTER: Category v  Size v  Colour v  Price Range v  | Sort: Newest   |
| 32 Styles (Dynamically rendered from PostgreSQL)                      |
+-----------------------------------------------------------------------+
| +-------------+  +-------------+  +-------------+  +-------------+    |
| | [3:4 Image] |  | [3:4 Image] |  | [3:4 Image] |  | [3:4 Image] |    |
| | Ribbed      |  | Relaxed     |  | Column Midi |  | Artisan     |    |
| | Everyday Top|  | Linen Shirt |  | Shirt Dress |  | Co-ord Set  |    |
| | ₹790        |  | ₹1,990      |  | ₹2,990      |  | ₹4,890      |    |
| | (•)(•)(•)   |  | (•)(•)      |  | (•)(•)      |  | (•)         |    |
| +-------------+  +-------------+  +-------------+  +-------------+    |
| +-------------+  +-------------+  +-------------+  +-------------+    |
| | [3:4 Image] |  | [3:4 Image] |  | [3:4 Image] |  | [3:4 Image] |    |
| | Poplin Day  |  | Wide Pleated|  | Tiered Maxi |  | Structured  |    |
| | Blouse      |  | Trouser     |  | Dress       |  | Wool Coat   |    |
| | ₹1,490      |  | ₹2,490      |  | ₹3,490      |  | ₹5,490      |    |
| | (•)(•)      |  | (•)(•)      |  | (•)(•)      |  | (•)         |    |
| +-------------+  +-------------+  +-------------+  +-------------+    |
+-----------------------------------------------------------------------+
```

---

### 4.4 Product Detail Page (PDP) Wireframe

```text
+-----------------------------------------------------------------------+
| HEADER                                                                |
+-----------------------------------------------------------------------+
| Home / Women / Shirts / Relaxed Poplin Shirt                          |
|                                                                       |
| +-----------------------------------+  +----------------------------+ |
| |                                   |  | RELAXED POPLIN SHIRT       | |
| |   [3:4 Gallery - Primary Front]   |  | ₹1,990                     | |
| |   (Cloudinary CDN delivery)       |  | Inclusive of all taxes     | |
| +-----------------------------------+  | ★★★★☆ (18 Verified Reviews)| |
| |                                   |  |                            | |
| |   [3:4 Gallery - Detail / Back]   |  | COLOUR: Warm Oat           | |
| |                                   |  | (●) Warm Oat  ( ) Charcoal | |
| +-----------------------------------+  |                            | |
| |                                   |  | SIZE          [Size Guide] | |
| |   [3:4 Gallery - Fabric Macro]    |  | [XS] [ S ] [ M ] [ L ] [XL]| |
| |                                   |  | Status: In stock — 6 left  | |
| |                                   |  |                            | |
| |                                   |  | [      ADD TO BAG        ] | |
| |                                   |  | [  SAVE TO WISHLIST   ♡  ] | |
| |                                   |  |                            | |
| |                                   |  | Pincode Delivery Check:    | |
| |                                   |  | [ 110001       ] [ Check ] | |
| |                                   |  | Estimated delivery: 3 days | |
| |                                   |  |                            | |
| |                                   |  | v Garment Silhouette & Fit | |
| |                                   |  | v Fabric Composition & Care| |
| |                                   |  | v Shipping & 7-Day Returns | |
| |                                   |  | v Verified Customer Reviews| |
| +-----------------------------------+  +----------------------------+ |
+-----------------------------------------------------------------------+
```

---

### 4.5 Product-Specific Size Guide Modal

```text
+-----------------------------------------------------------------------+
| SIZE GUIDE — RELAXED POPLIN SHIRT                                [ X ]|
+-----------------------------------------------------------------------+
| Fit: Relaxed Cut (Designed with 6–8 cm intended ease)                 |
| Note: These are finished garment dimensions laid flat, not body sizes.|
|                                            Units: [● CM]  [○ INCHES]  |
|-----------------------------------------------------------------------|
| Size | Chest Width | Shoulder Width | Garment Length | Sleeve Length  |
|------|-------------|----------------|----------------|----------------|
| XS   | 51.0 cm     | 44.0 cm        | 72.0 cm        | 60.5 cm        |
| S    | 53.5 cm     | 45.5 cm        | 73.5 cm        | 61.5 cm        |
| M    | 56.0 cm     | 47.0 cm        | 75.0 cm        | 62.5 cm        |
| L    | 58.5 cm     | 48.5 cm        | 76.5 cm        | 63.5 cm        |
| XL   | 61.0 cm     | 50.0 cm        | 78.0 cm        | 64.5 cm        |
|-----------------------------------------------------------------------|
| HOW TO MEASURE A FLAT-LAID SHIRT                                      |
| +----------------------------------+ 1. Chest: Underarm to underarm.  |
| |    [Flat Garment Diagram]        | 2. Shoulder: Seam to seam.       |
| |      <--- Shoulder --->          | 3. Length: Collar to hem.        |
| |     +------------------+         | 4. Sleeve: Shoulder to cuff.     |
| |     |   <-- Chest -->  |         |                                  |
| +----------------------------------+ Tolerances: Handcrafted ±0.75 cm |
+-----------------------------------------------------------------------+
```

---

### 4.6 Shopping Bag (Slide-Over Drawer & `/cart`)

```text
+-----------------------------------------------------------------------+
| SHOPPING BAG (2)                                                 [ X ]|
+-----------------------------------------------------------------------+
| ✓ Complimentary shipping unlocked (Orders above ₹1,999)               |
|-----------------------------------------------------------------------|
| +--------+  Relaxed Poplin Shirt                                      |
| | [3:4]  |  Warm Oat / Size M                                         |
| | Thumb  |  ₹1,990                                                    |
| +--------+  [ -  1  + ]                                       Remove  |
|-----------------------------------------------------------------------|
| +--------+  Pleated Wide Trouser                                      |
| | [3:4]  |  Charcoal / Size 32                                        |
| | Thumb  |  ₹3,490                                                    |
| +--------+  [ -  1  + ]                                       Remove  |
|-----------------------------------------------------------------------|
| Promo Code: [ MIRA10        ] [ Apply ]                               |
|-----------------------------------------------------------------------|
| Subtotal (incl. GST)                                          ₹5,480  |
| Shipping (Standard Courier)                                     Free  |
|-----------------------------------------------------------------------|
| [                   PROCEED TO CHECKOUT                             ] |
+-----------------------------------------------------------------------+
```

---

### 4.7 Checkout Wireframe (Distraction-Free Mobile-First)

```text
+-----------------------------------------------------------------------+
| M I R A                                          100% Encrypted & Safe|
+-----------------------------------------------------------------------+
| 1. CONTACT & DELIVERY ADDRESS         | ORDER SUMMARY (2 Items)       |
| Full Name:    [____________________]  | +----+ Relaxed Poplin Shirt   |
| Phone (+91):  [____________________]  | |    | Oat / M  Qty 1  ₹1,990 |
| Address L1:   [____________________]  | +----+ Pleated Trouser        |
| City:         [__________] Pin:[____] | |    | Coal / 32 Qty 1 ₹3,490 |
| State:        [ Maharashtra (MH) v ]  | +----+                        |
|                                       | ----------------------------- |
| 2. SHIPPING METHOD                    | Item Subtotal          ₹5,480 |
| (●) Standard Express Courier (Free)   | Delivery                 Free |
|                                       | Taxes (Incl. in Total):       |
| 3. PAYMENT METHOD                     |   IGST (12%)          ₹587.14 |
| (●) Razorpay (UPI, Cards, Netbanking) | ----------------------------- |
| ( ) Cash on Delivery (COD)            | TOTAL PAYABLE          ₹5,480 |
|                                       |                               |
| [        COMPLETE & PAY ₹5,480       ]| [Razorpay 256-bit Secured]    |
+-----------------------------------------------------------------------+
```

---

### 4.8 Admin Operations, Production & Profitability Dashboard

```text
+-------------------------------------------------------------------------+
| MIRA ATELIER ADMIN  | Overview | Catalogue | Sizing | Production | QC | Orders | Ops |
+-------------------------------------------------------------------------+
| OPERATIONS & UNIT ECONOMICS     [Last 30 Days v]  [Category: All v]     |
|-------------------------------------------------------------------------|
| +----------------+ +----------------+ +----------------+ +-------------+|
| | NET REVENUE    | | GROSS MARGIN   | | EST. CONTRIB.  | | COMPLETED   ||
| | (Excl. Tax)    | | (Post Manuf.)  | | MARGIN         | | ORDERS      ||
| | ₹6,42,800      | | ₹3,72,824 (58%)| | ₹2,63,548 (41%)| | 184         ||
| +----------------+ +----------------+ +----------------+ +-------------+|
| (Cost metrics restricted strictly to authenticated admin session)       |
|-------------------------------------------------------------------------|
| OWN-FACILITY PRODUCTION BATCHES (Cutting → Stitching → Finishing)       |
| Batch #   | Product / SKU        | Stage      | Planned | Done | QC St  |
| MB-26-041 | Poplin Shirt / Oat /M| FINISHING  | 50      | 48   | PENDING|
| MB-26-042 | Pleat Trouser/Coal/32| STITCHING  | 30      | 12   | —      |
| MB-26-043 | Heavy Tee / Black / L| QC_PENDING | 60      | 60   | [INSP] |
|-------------------------------------------------------------------------|
| FINISHED-GOODS INVENTORY (Sellable Stock by SKU)                        |
| SKU Code       | Garment / Variant      | On Hand | Reserved | Sellable |
| MR-POP-OAT-M   | Poplin Shirt / Oat / M | 24      | 3        | 21       |
| MR-TEE-BLK-L   | Heavy Tee / Black / L  | 42      | 4        | 38       |
| MR-PLT-CHR-32  | Pleat Trouser/Coal/ 32 | 3       | 1        | 2 (!)    |
+-------------------------------------------------------------------------+
```

---

### 4.9 Admin Portal — Product Creation & Publishing Workflow (Non-Technical UI)

```text
+-------------------------------------------------------------------------+
| MIRA ADMIN > Catalogue > Products > [ New Product ]                     |
+-------------------------------------------------------------------------+
| Status: [ DRAFT ]   [DISCARD]   [SAVE DRAFT]  [PREVIEW PDP]  [PUBLISH]  |
+-------------------------------------------------------------------------+
| TAB NAVIGATION:                                                         |
| [1. Basic Info]  [2. Media]  [3. Variants & Pricing]  [4. Sizing] [5.SEO]|
|-------------------------------------------------------------------------|
| 1. BASIC INFORMATION & STORYTELLING                                     |
| Product Title:  [ Relaxed Poplin Shirt                                ] |
| Slug (URL):     /products/[ relaxed-poplin-shirt ]   [Edit Slug]        |
| Category:       [ Shirts & Tops v ]   Subcategory: [ Casual Shirts v ]  |
| Gender / Line:  (●) Women   ( ) Men   ( ) Unisex                        |
| Collection:     [ Monsoon Linen Edit v ]                                |
| Short Summary:  [ Breathable Egyptian cotton poplin with a relaxed drop]|
| Full Story:     [ A contemporary boxy silhouette tailored with a drop..]|
| Key Highlights: [+] "100% Giza Cotton"  [+] "French Seam Stitching"     |
| Fabric & Care:  [ Machine wash cold, line dry in shade. Warm iron.    ] |
| Fit Type:       [ Relaxed Cut v ] (Features 6-8 cm intended ease)       |
|-------------------------------------------------------------------------|
| 2. MEDIA GALLERY (Cloudinary Direct Uploader)                           |
| [ + Drag and Drop Images or Click to Browse ] (JPEG, PNG, WEBP, max 5MB)|
| Reorder images by dragging. The first image will be the primary 3:4 hero|
| +------------+  +------------+  +------------+                          |
| | [3:4 Thumb]|  | [3:4 Thumb]|  | [3:4 Thumb]|                          |
| | (●) Primary|  | ( ) Set Pri|  | ( ) Set Pri|                          |
| | Alt: "Front"  | Alt: "Back"|  | Alt: "Close"|                          |
| | [Replace][x]  | [Replace][x|  | [Replace][x]                          |
| +------------+  +------------+  +------------+                          |
|-------------------------------------------------------------------------|
| 3. VARIANTS & SKU MATRIX                                                |
| Colours: [x] Warm Oat (#DFD7CA)  [x] Charcoal (#2A2927)  [+ Add Colour] |
| Sizes:   [x] XS  [x] S  [x] M  [x] L  [x] XL             [+ Custom Size]|
|                                                                         |
| Generated Variant SKUs: (10 SKUs Generated)                             |
| SKU Code       | Colour   | Size | Price (₹) | MRP (₹) | Active? | Stock|
| MR-POP-OAT-XS  | Warm Oat | XS   | [ 1,990 ] | [ 2,490]|   [x]   | [10] |
| MR-POP-OAT-S   | Warm Oat | S    | [ 1,990 ] | [ 2,490]|   [x]   | [15] |
| MR-POP-OAT-M   | Warm Oat | M    | [ 1,990 ] | [ 2,490]|   [x]   | [24] |
| MR-POP-CHR-S   | Charcoal | S    | [ 1,990 ] | [ 2,490]|   [x]   | [12] |
|-------------------------------------------------------------------------|
| 4. SIZING & TECH SPECIFICATIONS                                         |
| Size Chart:    [ Women's Relaxed Shirt Chart (Standard v2) v ]           |
|                [+ Or Create Custom Measurement Chart for this Product]  |
| Finished Dimensions (cm):                                               |
| Chest: XS: 51.0 | S: 53.5 | M: 56.0 | L: 58.5 | XL: 61.0 cm             |
| Length: XS: 72.0 | S: 73.5 | M: 75.0 | L: 76.5 | XL: 78.0 cm            |
|-------------------------------------------------------------------------|
| 5. SHIPPING ATTRIBUTES & SEO                                            |
| Garment Weight (g): [ 240 ]   Package (cm): L:[30] x B:[22] x H:[3]     |
| HSN / Tax Code:     [ 6205 - Cotton Garments (12% GST) v ]              |
| Search Keywords:    [ cotton, shirt, poplin, relaxed, everyday, summer ]|
| SEO Meta Title:     [ Relaxed Poplin Shirt | Contemporary Indian Design]|
| SEO Meta Desc:      [ Shop the Relaxed Poplin Shirt by MIRA in Giza cot]|
|-------------------------------------------------------------------------|
| VALIDATION & PUBLISH GATE:                                              |
| ✓ All required fields complete   ✓ 3 Images uploaded   ✓ SKUs configured|
| [ PUBLISH PRODUCT TO STOREFRONT ] -> (Instantly live, no code/deploy)   |
+-------------------------------------------------------------------------+
```
