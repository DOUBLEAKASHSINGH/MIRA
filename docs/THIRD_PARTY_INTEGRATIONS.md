# MIRA — Third-Party Integrations & External Services Architecture

> **Project:** MIRA — Contemporary Indian Fashion Platform (Manufacturer-Owned D2C)  
> **Stage:** Stage 0 — Project Planning & Architecture  
> **Core Rule:** Maintain provider-independent abstractions where feasible; isolate external secrets; enforce webhook signature verification and idempotency deduplication across all incoming events.

---

## 1. Progressive Service Accounts Roadmap

You do not need to configure every third-party service on Day 1. Accounts are provisioned progressively as development reaches the relevant stage:

| Service | Category / Purpose | Implementation Stage | Credentials Required |
|---|---|---|---|
| **GitHub** | Source code & version control | **Stage 1** | GitHub repository access |
| **Neon / Supabase** | PostgreSQL database hosting | **Stage 1–2** | `DATABASE_URL`, `DIRECT_URL` |
| **Cloudinary** | Product image storage & CDN | **Stage 6** | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` |
| **Razorpay** | Online payments (UPI, Cards, Netbanking) | **Stage 7** | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` |
| **Resend** | Transactional emails | **Stage 8** | `RESEND_API_KEY`, Verified sending domain (`mira.in`) |
| **Shiprocket** | Logistics, rates & parcel tracking | **Stage 8** | `SHIPROCKET_EMAIL`, `SHIPROCKET_PASSWORD`, `SHIPROCKET_API_URL` |
| **Vercel** | Application hosting & edge network | **Stage 11** | Vercel team account, custom domain DNS |

---

## 2. Service Integration Specifications

### 2.1 Cloudinary (Managed Media Storage & CDN)
* **Purpose:** High-performance, responsive image hosting for all product photography, lookbook banners, and category assets.
* **Architectural Invariant:** Binary image blobs are **never stored in PostgreSQL**. Database records hold Cloudinary URLs, public IDs, dimensions, file size, alt text, and sort order.
* **Direct Signed Upload Workflow:**
  1. Admin opens the Product Builder in `/admin/products/new`.
  2. Browser requests a temporary upload signature from `/api/admin/media/signature`.
  3. Server verifies authenticated admin role and signs the upload parameters using `CLOUDINARY_API_SECRET` and a 15-minute timestamp.
  4. Browser uploads the image directly to Cloudinary's upload API via HTTPS multipart form.
  5. Cloudinary returns asset metadata (`public_id`, `secure_url`, `width`, `height`, `format`, `bytes`).
  6. Admin portal persists this metadata to `ProductImage` in PostgreSQL.
* **Security Guardrails:**
  * `CLOUDINARY_API_SECRET` is strictly server-side and never bundled in client JavaScript.
  * Upload validation restricts formats to `image/jpeg`, `image/png`, `image/webp`.
  * Max file size: 5MB per image.
  * Recommended image ratio: `3:4` portrait (minimum 1200x1600px).
* **Delivery Transformations:**
  * Format & Quality: Automated WebP/AVIF delivery with `f_auto,q_auto`.
  * Responsive Sizing: Cloudinary CDN serves optimized sizes based on device DPR (e.g. 640w for mobile, 1200w for desktop).

---

### 2.2 Razorpay (Payment Gateway)
* **Purpose:** Seamless, high-conversion online payment processing for Indian customers across UPI (Google Pay, PhonePe, Paytm), Credit/Debit Cards, Netbanking, and Wallets.
* **Prepaid Payment Lifecycle:**
  1. Customer proceeds to final step in `/checkout`.
  2. Server verifies available SKU stock and calculates server-authoritative grand total in integer paise.
  3. Server invokes Razorpay API (`POST /v1/orders`) with `amount` (in paise, e.g. `548000` for ₹5,480.00) and `currency: "INR"`.
  4. Razorpay returns `razorpay_order_id`.
  5. Storefront mounts the standard Razorpay Checkout modal with MIRA branding and theme colour (`#181816`).
  6. Upon completion, Razorpay returns `razorpay_payment_id`, `razorpay_order_id`, and `razorpay_signature`.
  7. Storefront submits these credentials to `/api/payments/razorpay/verify`.
  8. Server verifies signature using HMAC-SHA256 (`crypto.createHmac('sha256', secret).update(order_id + "|" + payment_id).digest('hex')`).
  9. Upon match, order status is updated to `CONFIRMED`, stock reservation is committed, and confirmation email is triggered.
* **Webhook Architecture & Idempotency:**
  * Endpoint: `/api/webhooks/razorpay`
  * Signature Header: `x-razorpay-signature`
  * Processed Events: `payment.captured`, `payment.failed`, `refund.processed`.
  * Idempotency Check: Every incoming event checks `WebhookEvent.externalEventId`. Duplicate deliveries return HTTP 200 immediately without mutating order state.
* **Testing Sandbox:**
  * Utilizes Razorpay Test Keys (`rzp_test_...`) during Stage 7 and Stage 10 testing. Live keys (`rzp_live_...`) are enabled only in Stage 11 after explicit owner approval.

---

### 2.3 Cash on Delivery (COD) Engine
* **Purpose:** Accommodate Indian customers preferring payment upon physical delivery.
* **Rules & Guardrails:**
  * Pincode serviceability check: Verified against courier partner capabilities.
  * Configurable order cap: e.g. maximum ₹3,000 order value for COD.
  * Independent lifecycle status: Tracked via `PaymentTransaction.status = CREATED` until courier collects cash upon delivery.

---

### 2.4 Shiprocket / Logistics Carrier Integration
* **Purpose:** Automated shipping rate quotation, courier allocation (Delhivery, BlueDart, DTDC, Ekart), AWB creation, shipping label generation, and tracking.
* **Provider-Independent Architecture (`src/lib/shipping/`):**
  * Core order code interacts strictly with the `ShippingProvider` interface (`checkServiceability`, `calculateRates`, `createShipment`, `generateLabel`, `getTracking`, `cancelShipment`, `verifyWebhook`).
  * `MockShippingProvider`: Implemented first for offline development, integration tests, and CI builds without consuming live carrier credits.
  * `ShiprocketAdapter`: Implements `ShippingProvider`, encapsulating Shiprocket authentication, payload translation, error mapping, and retry policies.
* **Operational Workflow:**
  1. Checkout queries `calculateRates()` using total garment weight and packaging volume.
  2. When order is confirmed, admin clicks `[Create Shipment]` in `/admin/orders/[id]`.
  3. Adapter calls Shiprocket API: passes MIRA's warehouse pickup address, customer delivery address, parcel dimensions, and item HSN codes.
  4. Shiprocket returns AWB code and courier name.
  5. System downloads official 4x6 thermal shipping label PDF.
  6. Package is packed at MIRA facility and handed to courier pickup.
* **Webhook & Tracking Synchronization:**
  * Endpoint: `/api/webhooks/shipping/shiprocket`
  * Normalizes courier tracking updates into `NormalizedShipmentStatus` (`PICKUP_SCHEDULED`, `IN_TRANSIT`, `OUT_FOR_DELIVERY`, `DELIVERED`, `RTO_INITIATED`, `RTO_DELIVERED`).
  * Appends status entries to `ShipmentEvent` for real-time customer tracking timelines.

---

### 2.5 Resend (Transactional Email)
* **Purpose:** Reliable delivery of branded transactional notifications.
* **Sending Domain:** Verified domain `mira.in` with DKIM, SPF, and DMARC records configured.
* **Transactional Email Catalog (React Email Components):**
  1. *Order Confirmation:* Detailed order summary, item list, delivery address, estimated delivery date, and attached official GST Tax Invoice PDF.
  2. *Shipment Dispatched:* Courier name, AWB number, and one-click tracking URL.
  3. *Out for Delivery:* Morning notification alert.
  4. *Delivery Confirmation:* Delivery confirmation and 7-day return/exchange window details.
  5. *Order Cancellation & Refund:* Confirmation of cancellation and Razorpay refund ARN / reference number.
  6. *Account Security:* Password reset link with 15-minute token expiry.
* **Resilience:** Email dispatch is decoupled from core order creation via background queue or async promise; third-party email latency never blocks checkout completion.

---

### 2.6 PostgreSQL & Neon / Supabase
* **Purpose:** Relational database hosting supporting ACID transactions, row locking, and high-concurrency connections.
* **Connection Architecture:**
  * `DATABASE_URL`: Connection-pooled URL (PgBouncer) for high-frequency serverless Next.js API route handlers.
  * `DIRECT_URL`: Direct PostgreSQL connection URL for Prisma CLI migrations (`prisma migrate dev`, `prisma migrate deploy`).
* **Backup Policy:**
  * Automated daily snapshots with point-in-time recovery (PITR) enabled.

---

### 2.7 Vercel (Application Hosting & Edge Delivery)
* **Purpose:** High-availability serverless and edge hosting for the Next.js App Router application.
* **Key Features Leveraged:**
  * Global Edge CDN for static assets and page cache delivery.
  * On-Demand Incremental Static Regeneration (ISR): `revalidateTag` and `revalidatePath` support instantaneous catalogue updates without rebuilding.
  * Automatic SSL/TLS certificate provisioning.
  * Custom domain routing (`mira.in` and `www.mira.in`).

---

### 2.8 GitHub (Source Code & Version Control)
* **Purpose:** Collaborative source code tracking and CI/CD automation.
* **Security Rules:**
  * `.gitignore` strictly excludes `.env`, `.env.local`, `node_modules/`, and build artifacts.
  * Branch protection enabled on `main` branch: requires passing TypeScript checks and automated tests before merge.
