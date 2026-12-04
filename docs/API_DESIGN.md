# MIRA — Complete API Architecture & Endpoint Specification

> **Project:** MIRA — Contemporary Indian Fashion Platform (Manufacturer-Owned D2C)  
> **Stage:** Stage 0 — Project Planning & Architecture  
> **API Style:** Next.js App Router Route Handlers (`app/api/*`) + Server Actions  
> **Monetary Unit:** Integer paise (`BIGINT` serialized as safe numeric strings or integer numbers)  
> **Security:** Server-side Role-Based Access Control (`ADMIN`, `CATALOGUE_MANAGER`), timing-safe webhook verification, atomic transactions

---

## 1. General Architectural Principles

### 1.1 Uniform Response Envelope
All API endpoints return a standardized JSON response:
```json
// Success Response (HTTP 200/201)
{
  "success": true,
  "data": { ... },
  "meta": {
    "timestamp": "2026-11-16T12:00:00.000Z",
    "requestId": "req_mira_abc123"
  }
}

// Error Response (HTTP 400/401/403/404/409/500)
{
  "success": false,
  "error": {
    "code": "OUT_OF_STOCK",
    "message": "Requested size is currently unavailable.",
    "details": [
      { "field": "quantity", "issue": "Available stock is 2, requested 4" }
    ]
  },
  "meta": {
    "timestamp": "2026-11-16T12:00:00.000Z",
    "requestId": "req_mira_abc123"
  }
}
```

### 1.2 Authentication & Authorization Guard
- Storefront customer sessions are verified using HTTP-only secure cookies (`auth()`).
- All `/api/admin/*` endpoints strictly enforce server-side role verification:
  ```ts
  const session = await auth();
  if (!session || (session.user.role !== 'ADMIN' && session.user.role !== 'CATALOGUE_MANAGER')) {
    return NextResponse.json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Admin access required' } }, { status: 403 });
  }
  ```

---

## 2. Storefront Public & Customer APIs

### 2.1 Catalogue & Browsing
#### `GET /api/catalogue/products`
Retrieves a paginated list of published products with dynamic facet filters.
- **Query Parameters:**
  - `category` (string, slug)
  - `gender` (`MEN` | `WOMEN` | `UNISEX`)
  - `size` (comma-separated string, e.g. `M,L,32`)
  - `colour` (comma-separated string, e.g. `Warm Oat,Charcoal`)
  - `minPrice` (integer paise)
  - `maxPrice` (integer paise)
  - `inStockOnly` (boolean)
  - `sort` (`featured` | `newest` | `price_asc` | `price_desc`)
  - `page` (default `1`), `limit` (default `20`)
- **Response:**
  ```json
  {
    "success": true,
    "data": {
      "products": [
        {
          "id": "prod_1",
          "name": "Relaxed Poplin Shirt",
          "slug": "relaxed-poplin-shirt",
          "fitLabel": "RELAXED",
          "gender": "WOMEN",
          "primaryImage": {
            "url": "https://res.cloudinary.com/mira/image/upload/v1/products/poplin-oat-1.webp",
            "altText": "Relaxed Poplin Shirt in Warm Oat front"
          },
          "priceRange": {
            "minSellingPricePaise": 199000,
            "maxSellingPricePaise": 199000,
            "compareAtPricePaise": 249000
          },
          "availableColours": [
            { "name": "Warm Oat", "hex": "#DFD7CA" },
            { "name": "Charcoal", "hex": "#2A2927" }
          ],
          "availableSizes": ["XS", "S", "M", "L", "XL"]
        }
      ],
      "pagination": {
        "page": 1,
        "totalPages": 2,
        "totalCount": 28
      }
    }
  }
  ```

#### `GET /api/catalogue/products/[slug]`
Retrieves full details for a single published garment.
- **Response:**
  Includes full story, highlights, care, 3:4 Cloudinary image gallery, active SKU variants with real-time stock levels, and the linked Indian size chart with finished dimensions in `cm` and calculated inch equivalents.

#### `GET /api/catalogue/categories`
Returns the active category tree with promotional banners.

#### `GET /api/catalogue/search`
- **Query:** `?q=linen+shirt`
- Searches across product titles, descriptions, categories, and search tags.

---

### 2.2 Shopping Cart & Coupons
#### `POST /api/cart/items`
Adds an item to the cart or increments its quantity.
- **Request Body:**
  ```json
  {
    "variantId": "var_poplin_oat_m",
    "quantity": 1
  }
  ```
- **Validation:** Verifies variant is active and `stockOnHand - reservedStock - heldStock >= quantity`.

#### `PUT /api/cart/items/[id]`
Updates item quantity with stock validation.

#### `DELETE /api/cart/items/[id]`
Removes an item from the cart.

#### `POST /api/cart/coupon`
Validates and attaches a promo code to the cart session.
- **Request Body:** `{ "code": "MIRA10" }`
- **Validation:** Verifies coupon validity window, minimum cart value, and per-user redemption limits.

---

### 2.3 Checkout, Orders & Payments
#### `POST /api/checkout/quote`
Server-authoritative calculation of shipping charges, discounts, and GST breakdown based on delivery address.
- **Request Body:**
  ```json
  {
    "deliveryPostalCode": "400001",
    "stateSubdivisionCode": "IN-MH",
    "gstStateCode": "27"
  }
  ```
- **Response:**
  ```json
  {
    "success": true,
    "data": {
      "subtotalPaise": 548000,
      "discountPaise": 0,
      "shippingChargePaise": 0,
      "taxBreakdown": {
        "taxRegime": "INTER_STATE",
        "taxableValuePaise": 489286,
        "cgstPaise": 0,
        "sgstPaise": 0,
        "igstPaise": 58714,
        "rateBps": 1200
      },
      "grandTotalPaise": 548000
    }
  }
  ```

#### `POST /api/checkout/orders`
Creates an order inside an atomic database transaction.
- **Request Body:**
  ```json
  {
    "cartId": "cart_123",
    "deliveryAddress": {
      "recipientName": "Aarav Sharma",
      "phone": "9876543210",
      "line1": "Flat 402, Sea Green Apts",
      "city": "Mumbai",
      "stateSubdivisionCode": "IN-MH",
      "gstStateCode": "27",
      "postalCode": "400001"
    },
    "paymentMethod": "RAZORPAY"
  }
  ```
- **Execution:**
  1. Conditionally decrements/reserves stock (`reservedQty = reservedQty + qty`).
  2. Creates immutable `Order`, `OrderItem`, and `OrderTaxSnapshot` records.
  3. Returns `orderNumber` and `grandTotalPaise`.

#### `POST /api/payments/razorpay/order`
Initiates a payment order with Razorpay.
- **Request Body:** `{ "orderId": "ord_mira_1042" }`
- **Response:** `{ "razorpayOrderId": "order_EKf33rhsh2", "amount": 548000, "currency": "INR" }`

#### `POST /api/payments/razorpay/verify`
Server-side HMAC-SHA256 signature verification upon checkout completion.
- **Request Body:**
  ```json
  {
    "orderId": "ord_mira_1042",
    "razorpayPaymentId": "pay_29QQoUBcxrSNfd",
    "razorpayOrderId": "order_EKf33rhsh2",
    "razorpaySignature": "9ef52b8098c4...hash..."
  }
  ```
- **Execution:** Confirms order, releases stock reservation to sold status, records `PaymentTransaction`, and triggers confirmation email via Resend.

---

### 2.4 Post-Purchase, Tracking & Returns
#### `GET /api/orders/[orderNumber]/tracking`
Returns real-time courier tracking events from `ShipmentEvent` logs.

#### `POST /api/returns`
Submits a customer return or exchange request.
- **Request Body:**
  ```json
  {
    "orderId": "ord_mira_1042",
    "orderItemId": "item_1",
    "type": "RETURN",
    "reason": "SIZE_TOO_LARGE",
    "customerNotes": "Would like a size S instead"
  }
  ```

---

## 3. Admin Management Portal APIs (Server-RBAC Protected)

### 3.1 Catalogue & Zero-Code Product Management
#### `GET /api/admin/products`
Lists all products with status (`DRAFT`, `ACTIVE`, `ARCHIVED`), SKU counts, and total inventory.

#### `POST /api/admin/products`
Creates a new product draft.
- **Request Body:**
  ```json
  {
    "name": "Relaxed Poplin Shirt",
    "slug": "relaxed-poplin-shirt",
    "shortDescription": "Breathable Egyptian cotton poplin with a relaxed drop shoulder.",
    "fullDescription": "A contemporary boxy silhouette tailored with a drop shoulder...",
    "highlights": ["100% Giza Cotton", "French Seam Stitching", "Mother of Pearl Buttons"],
    "fabricComposition": "100% Giza Cotton Poplin (80s Two-Ply)",
    "careInstructions": "Machine wash cold, line dry in shade. Warm iron.",
    "fitLabel": "RELAXED",
    "gender": "WOMEN",
    "categoryId": "cat_shirts",
    "weightGrams": 240,
    "packageLengthCm": 30.0,
    "packageBreadthCm": 22.0,
    "packageHeightCm": 3.0,
    "hsnCode": "6205",
    "tags": ["cotton", "shirt", "poplin", "relaxed", "summer"],
    "seoTitle": "Relaxed Poplin Shirt | Contemporary Indian Design",
    "seoDescription": "Shop the Relaxed Poplin Shirt by MIRA in pure Giza cotton."
  }
  ```

#### `PUT /api/admin/products/[id]`
Updates attributes of an existing product.

#### `POST /api/admin/products/[id]/publish`
Validates required fields and publishes the product to the live storefront.
- **Validation Checks:**
  1. Product has at least 1 primary image.
  2. Product has at least 1 active variant with a price > 0.
  3. Product has non-empty descriptions and category.
- **Cache Revalidation Execution:**
  ```ts
  revalidateTag('catalogue');
  revalidateTag(`product-${product.slug}`);
  revalidatePath('/products/[slug]', 'page');
  ```
- **Result:** Product appears immediately on storefront with zero code changes or redeployments.

#### `POST /api/admin/products/[id]/archive`
Transitions status to `ARCHIVED`, purges storefront caches, and removes garment from active PLPs.

---

### 3.2 Cloudinary Media Management
#### `POST /api/admin/media/signature`
Generates a secure signed upload ticket for Cloudinary direct uploads.
- **Request Body:** `{ "folder": "mira/products" }`
- **Response:**
  ```json
  {
    "success": true,
    "data": {
      "timestamp": 1773662400,
      "signature": "b6a88b577e0...",
      "apiKey": "918237461928",
      "cloudName": "mira-fashion",
      "folder": "mira/products"
    }
  }
  ```

#### `POST /api/admin/media/sync`
Persists uploaded Cloudinary metadata to `ProductImage`.

#### `POST /api/admin/media/reorder`
Updates the sort order and primary image flag for a product's gallery.

---

### 3.3 Indian Sizing & Measurements
#### `POST /api/admin/sizing/charts`
Creates or updates a versioned garment measurement specification.
- **Request Body:**
  ```json
  {
    "name": "Women's Relaxed Shirt Chart",
    "garmentGroup": "SHIRTS",
    "measurements": [
      {
        "sizeLabel": "M",
        "entries": [
          { "measurementKey": "CHEST_CIRCUMFERENCE", "finishedValueCm": 56.0 },
          { "measurementKey": "SHOULDER_WIDTH", "finishedValueCm": 47.0 },
          { "measurementKey": "GARMENT_LENGTH", "finishedValueCm": 75.0 },
          { "measurementKey": "SLEEVE_LENGTH", "finishedValueCm": 62.5 }
        ]
      }
    ]
  }
  ```

---

### 3.4 Lean Manufacturing & Quality Control
#### `POST /api/admin/production/batches`
Creates a production batch for a specific SKU/run (`plannedQty`, `patternVersionId`, `productSizeSpecificationId`).

#### `PUT /api/admin/production/batches/[id]/status`
Updates production progress: `PLANNED` → `CUTTING` → `STITCHING` → `FINISHING` → `QC_PENDING` → `COMPLETED`.

#### `POST /api/admin/qc/inspections`
Submits quality and measurement inspection results.
- **Request Body:**
  ```json
  {
    "productionBatchId": "batch_mb_26_041",
    "inspectedQty": 50,
    "acceptedQty": 48,
    "rejectedQty": 2,
    "heldQty": 0,
    "measurementChecks": [
      { "measurementKey": "CHEST_CIRCUMFERENCE", "expectedCm": 56.0, "actualCm": 56.2, "result": "PASS" }
    ]
  }
  ```
- **Invariant:** Only `acceptedQty` triggers an automatic `FinishedGoodsMovement` into sellable inventory.

---

### 3.5 Logistics & GST Invoicing
#### `POST /api/admin/orders/[id]/ship`
Dispatches a package via `ShippingProvider` (Shiprocket adapter), creates AWB, assigns courier, and downloads the 4x6 thermal shipping label PDF.

#### `POST /api/admin/invoices/[id]/pdf`
Generates an official GST-compliant tax invoice PDF with sequential invoice numbering.

#### `POST /api/admin/invoices/[id]/credit-note`
Generates a GST credit note for processed refunds.

---

## 4. Webhook Ingestion APIs

### 4.1 Razorpay Webhook (`POST /api/webhooks/razorpay`)
- **Headers:** `x-razorpay-signature`
- **Verification:** Evaluates HMAC-SHA256 signature against `RAZORPAY_WEBHOOK_SECRET`.
- **Idempotency:** Checks `WebhookEvent.externalEventId`. Duplicate events return HTTP 200 immediately without reprocessing.
- **Events Handled:** `payment.captured`, `payment.failed`, `refund.processed`.

### 4.2 Courier Shipping Webhook (`POST /api/webhooks/shipping/[provider]`)
- **Headers:** `x-shipping-signature` / secret token
- **Idempotency:** Deduplicates by courier event ID.
- **Events Handled:** `PICKUP_SCHEDULED`, `IN_TRANSIT`, `OUT_FOR_DELIVERY`, `DELIVERED`, `RTO_INITIATED`, `RTO_DELIVERED`.
- **State Updates:** Appends to `ShipmentEvent` and updates order status.
