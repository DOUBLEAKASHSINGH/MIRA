# MIRA — Database Entity-Relationship Design (ERD)

> **Database:** PostgreSQL  
> **ORM:** Prisma  
> **Business Model:** Manufacturer-Owned, Single-Brand Contemporary Indian Fashion D2C (Own-Facility Production, Zero Supplier Dropshipping)  
> **Catalogue Architecture:** 100% Portal-Managed & Database-Driven (Full Admin CRUD, Cloudinary Media Metadata, Zero Code Dependency)  
> **Brand Positioning & Pricing:** Accessible Contemporary Fashion with tiered pricing (Essentials: ₹790–₹1,890, Core Contemporary: ₹1,990–₹3,490, Elevated Capsule: ₹3,490–₹5,490)  
> **Sizing:** Indian-Market Reference; Finished-Garment Measurements Primary (Internal Unit: `cm`)  
> **Monetary Units:** All monetary amounts are stored as PostgreSQL signed `BIGINT` integer paise (`₹1 = 100 paise`). Arbitrary-precision decimal arithmetic is used for tax rates and percentage calculations.

---

## 1. Complete Entity-Relationship Diagram

```mermaid
erDiagram
    User ||--o{ Account : auth
    User ||--o{ Session : has
    User ||--o{ Address : saves
    User ||--o{ Order : places
    User ||--o{ WishlistItem : saves
    User ||--o{ Review : writes
    User ||--o{ AdminAuditLog : performs

    Category ||--o{ Category : parent
    Category ||--o{ Product : categorises
    Collection ||--o{ ProductCollection : contains
    Product ||--o{ ProductCollection : grouped
    Product ||--o{ ProductImage : displays
    Product ||--o{ ProductVariant : has_skus
    Product ||--o{ Review : receives
    Product ||--o{ ProductSizeSpecification : uses
    Product ||--o{ PatternVersion : designs

    SizeStandard ||--o{ Size : defines
    SizeStandard ||--o{ SizeChart : basis
    SizeChart ||--o{ SizeChartEntry : contains
    Size ||--o{ SizeChartEntry : measured_for
    GarmentMeasurement ||--o{ SizeChartEntry : measured_point
    SizeChart ||--o{ ProductSizeSpecification : assigned
    ProductSizeSpecification ||--o{ MeasurementTolerance : defines
    GarmentMeasurement ||--o{ MeasurementTolerance : tolerated_for
    ProductVariant }o--|| Size : labelled

    %% V1 Lean Manufacturing & Quality Control (MIRA Facility)
    Product ||--o{ ProductionBatch : manufactured
    ProductionBatch }o--|| PatternVersion : uses_pattern
    ProductionBatch }o--|| ProductVariant : manufactures_sku
    ProductionBatch }o--|| ProductSizeSpecification : uses_size_spec
    ProductionBatch ||--o{ QualityInspection : inspected
    QualityInspection ||--o{ MeasurementInspection : measures
    GarmentMeasurement ||--o{ MeasurementInspection : checks
    ProductionBatch ||--o{ ProductionCostRecord : costs

    %% Finished Goods Inventory (SKU Level)
    InventoryLocation ||--o{ FinishedGoodsInventory : houses
    ProductVariant ||--o{ FinishedGoodsInventory : stocked_as
    ProductionBatch ||--o{ FinishedGoodsMovement : produces
    ProductVariant ||--o{ FinishedGoodsMovement : moves

    %% Customer Shopping & Cart
    User ||--o{ Cart : owns
    Cart ||--o{ CartItem : contains
    ProductVariant ||--o{ CartItem : selected
    ProductVariant ||--o{ WishlistItem : saved_sku
    Coupon ||--o{ CouponRedemption : redeemed
    User ||--o{ CouponRedemption : uses
    Order ||--o| CouponRedemption : applies

    %% Orders & Customer Fulfilment (MIRA Dispatches, Zero Supplier Dropshipping)
    Cart o|--o| Order : converted_from
    Order ||--o{ OrderItem : contains
    ProductVariant ||--o{ OrderItem : sold_as
    Order ||--o{ PaymentTransaction : paid_via
    Order ||--o{ FulfilmentGroup : dispatched_in
    FulfilmentGroup ||--o{ FulfilmentItem : contains
    OrderItem ||--o{ FulfilmentItem : packed_qty
    FulfilmentGroup ||--o{ Shipment : ships
    Shipment ||--o{ ShipmentEvent : tracks

    %% Returns, Exchanges & Refunds
    Order ||--o{ ReturnRequest : return_cases
    ReturnRequest ||--o{ ReturnItem : includes
    OrderItem ||--o{ ReturnItem : refers_to
    ReturnRequest ||--o{ RefundTransaction : refunds
    ReturnRequest ||--o{ ExchangeCase : exchange
    ExchangeCase ||--o{ ExchangeItem : contains
    ExchangeItem }o--|| ProductVariant : replacement_sku
    ExchangeCase }o--o| Order : replacement_order

    %% GST, Invoicing & Cost Ledger
    Order ||--o| OrderTaxSnapshot : tax_snapshot
    OrderTaxSnapshot ||--o{ OrderTaxLineSnapshot : lines
    OrderItem ||--o{ OrderTaxLineSnapshot : taxed_as
    Order ||--o| OrderCostLedger : cost_snapshot
    Order ||--o{ TaxInvoice : billed_by
    TaxInvoice ||--o{ TaxInvoiceLine : itemizes
    OrderItem ||--o{ TaxInvoiceLine : invoiced_line
    TaxInvoice ||--o{ CreditNote : adjusted_by
    WebhookEvent }o--o| Order : reconciles

    %% FUTURE PHASE: Raw-Material Procurement (Documented Extensions, Not v1)
    BillOfMaterials ||--o{ BillOfMaterialsItem : requires
    RawMaterial ||--o{ BillOfMaterialsItem : component
    MaterialSupplier ||--o{ MaterialPurchaseOrder : receives_orders
    MaterialPurchaseOrder ||--o{ MaterialPurchaseOrderLine : contains
    RawMaterial ||--o{ MaterialPurchaseOrderLine : ordered
    MaterialPurchaseOrder ||--o{ MaterialReceipt : received_as
    MaterialReceipt ||--o{ MaterialReceiptLine : contains
    RawMaterial ||--o{ MaterialReceiptLine : received
    RawMaterial ||--o{ MaterialInventory : stocked
    RawMaterial ||--o{ MaterialInventoryMovement : moves
    ProductionBatch ||--o{ MaterialConsumption : consumes
    RawMaterial ||--o{ MaterialConsumption : consumed
```

---

## 2. Detailed Entity Specifications

### 2.1 Identity & Customer Records
* **`User`**: `id` PK, `email` UK (nullable for phone-auth), `phone` UK (nullable), `name`, `passwordHash`, `role` (`CUSTOMER` | `ADMIN` | `CATALOGUE_MANAGER`), `isActive`, `createdAt`.
* **`Account`**: NextAuth provider account linking (`userId` FK, `provider`, `providerAccountId`).
* **`Session`**: Session tracking (`sessionToken` UK, `userId` FK, `expiresAt`).
* **`VerificationToken`**: Email/SMS verification tokens (`identifier`, `token`, `expiresAt`).
* **`Address`**: Stored customer addresses (`userId` FK, `label`, `recipientName`, `phone`, `line1`, `line2`, `city`, `stateSubdivisionCode` [e.g. `IN-DL`], `gstStateCode` [e.g. `07`], `postalCode`, `countryCode` [e.g. `IN`], `isDefault`).

### 2.2 Catalogue & Variant/SKU Domain (Fully Portal-Managed)
* **`Category`**: `id` PK, `name`, `slug` UK, `parentId` FK (hierarchical), `sortOrder`, `isActive`.
* **`Collection`**: Curated edits (`id` PK, `name`, `slug` UK, `description`, `heroImageUrl`, `isActive`).
* **`ProductCollection`**: Many-to-many join (`productId` FK, `collectionId` FK).
* **`Product`**: Design-level entity managed via Admin Portal:
  - `id` PK
  - `name` String (e.g. "Relaxed Poplin Shirt")
  - `slug` UK String (auto-generated, editable)
  - `shortDescription` String (nullable, summary for quick cards)
  - `fullDescription` Text (rich storytelling & garment notes)
  - `highlights` Json (array of strings, key bullet points)
  - `fabricComposition` String (e.g. "100% Giza Cotton Poplin")
  - `careInstructions` String (e.g. "Machine wash cold, line dry in shade")
  - `fitLabel` String (`REGULAR` | `SLIM` | `RELAXED` | `OVERSIZED`)
  - `gender` String (`MEN` | `WOMEN` | `UNISEX`)
  - `categoryId` FK
  - `taxCategoryId` FK
  - `hsnCode` String (e.g. "6205")
  - `weightGrams` Int (garment weight for shipping rate calculations)
  - `packageLengthCm` Decimal (package dimensions for shipping quotes)
  - `packageBreadthCm` Decimal
  - `packageHeightCm` Decimal
  - `tags` Json (search keywords & facet tags)
  - `seoTitle` String (nullable, custom meta title)
  - `seoDescription` String (nullable, custom meta description)
  - `status` (`DRAFT` | `ACTIVE` | `ARCHIVED`)
  - `publishedAt` DateTime (nullable)
  - `createdAt` DateTime, `updatedAt` DateTime
* **`ProductImage`**: Media gallery backed by Cloudinary managed storage:
  - `id` PK
  - `productId` FK
  - `publicId` String (Cloudinary asset ID)
  - `url` String (optimized Cloudinary delivery URL)
  - `secureUrl` String (HTTPS CDN URL)
  - `format` String (e.g. "webp", "jpg")
  - `width` Int, `height` Int
  - `bytes` Int (file size validation audit)
  - `colour` String (optional variant colour association)
  - `altText` String (accessible descriptive text)
  - `sortOrder` Int (drag-and-drop sort order)
  - `isPrimary` Boolean (primary 3:4 hero image)
* **`ProductVariant` (SKU)**: Sellable unit managed via Admin SKU matrix:
  - `id` PK
  - `productId` FK
  - `skuCode` UK String (e.g. "MR-POP-OAT-M")
  - `barcode` String (nullable EAN/UPC)
  - `colour` String (e.g. "Warm Oat")
  - `colourHex` String (e.g. "#DFD7CA" for UI swatches)
  - `sizeId` FK
  - `sellingPricePaise` BIGINT (e.g. 199000 for ₹1,990)
  - `compareAtPricePaise` BIGINT (nullable, optional comparison MRP)
  - `isActive` Boolean (toggle to disable individual variants)

### 2.3 Indian-Market Sizing & Finished-Garment Measurement Engine
* **`SizeStandard`**: Standard definition (`id` PK, `name` [e.g. "MIRA Indian-Market Sizing"], `version`, `status` [`DRAFT` | `APPROVED` | `RETIRED`]).
* **`Size`**: Group-specific sizes (`id` PK, `sizeStandardId` FK, `garmentGroup` [e.g. "SHIRTS", "TROUSERS", "DRESSES"], `label` [e.g. "XS", "S", "M", "L", "XL" or "30", "32"], `sortOrder`).
* **`GarmentMeasurement`**: Standard measurement points (`id` PK, `key` UK [e.g. `CHEST_CIRCUMFERENCE`, `SHOULDER_WIDTH`, `INSEAM`], `displayLabel`, `garmentGroup`, `measurementMethod`, `unit` [`CM`]).
* **`SizeChart`**: Versioned specification (`id` PK, `name`, `sizeStandardId` FK, `garmentGroup`, `version`, `status` [`APPROVED` | `DRAFT`]).
* **`SizeChartEntry`**: Authoritative dimension (`id` PK, `sizeChartId` FK, `sizeId` FK, `garmentMeasurementId` FK, `finishedValueCm` [Decimal]).
* **`ProductSizeSpecification`**: Product-to-chart mapping (`id` PK, `productId` FK, `sizeChartId` FK, `fitLabel` [`REGULAR` | `SLIM` | `RELAXED` | `OVERSIZED`], `version`).
* **`MeasurementTolerance`**: Permissible manufacturing deviation (`id` PK, `productSizeSpecificationId` FK, `garmentMeasurementId` FK, `lowerToleranceCm` [Decimal], `upperToleranceCm` [Decimal]).

### 2.4 Design & Lean Own-Facility Manufacturing (v1)
* **`PatternVersion`**: Garment cut & grading version (`id` PK, `productId` FK, `versionLabel`, `techPackUri`, `status` [`APPROVED` | `REVISED`]).
* **`ProductionBatch`**: Production run (`id` PK, `batchNumber` UK, `productId` FK, `productVariantId` FK, `patternVersionId` FK, `productSizeSpecificationId` FK, `plannedQty` [Int], `actualQty` [Int], `status` [`PLANNED` | `CUTTING` | `STITCHING` | `FINISHING` | `QC_PENDING` | `COMPLETED` | `CANCELLED`], `startedAt`, `completedAt`).
* **`QualityInspection`**: Inspection record (`id` PK, `productionBatchId` FK, `stage` [`IN_PROCESS` | `FINAL`], `inspectedQty` [Int], `acceptedQty` [Int], `rejectedQty` [Int], `heldQty` [Int], `inspectorId` FK, `outcome` [`PASS` | `FAIL` | `REWORK`], `inspectedAt`).
* **`MeasurementInspection`**: Finished garment physical check (`id` PK, `qualityInspectionId` FK, `productVariantId` FK, `garmentMeasurementId` FK, `expectedCm` [Decimal], `actualCm` [Decimal], `toleranceCm` [Decimal], `result` [`PASS` | `FAIL`]).
* **`ProductionCostRecord`**: Batch-level manufacturing cost tracking (`id` PK, `productionBatchId` FK, `costType` [`MATERIAL` | `DIRECT_LABOUR` | `OVERHEAD` | `PACKAGING`], `amountPaise` [BIGINT], `isEstimate` [Boolean], `notes`).

### 2.5 Finished-Goods Inventory (SKU Level)
* **`InventoryLocation`**: Warehouse/facility location (`id` PK, `name`, `code` UK, `addressJson`, `isActive`).
* **`FinishedGoodsInventory`**: Sellable stock (`id` PK, `productVariantId` FK, `inventoryLocationId` FK, `onHandQty` [Int], `reservedQty` [Int], `heldQty` [Int], `updatedAt`).
  * *Available Stock Formula:* `onHandQty - reservedQty - heldQty`.
* **`FinishedGoodsMovement`**: Immutable audit ledger (`id` PK, `productVariantId` FK, `inventoryLocationId` FK, `deltaQty` [Int], `movementType` [`PRODUCTION_RECEIPT` | `ORDER_RESERVE` | `ORDER_RELEASE` | `DISPATCH` | `RETURN_RESTOCK` | `QUALITY_HOLD` | `DAMAGE` | `CORRECTION`], `referenceId`, `note`, `createdAt`).

### 2.6 Customer Shopping, Discounts & Reviews
* **`Cart` & `CartItem`**: Cart session (`id` PK, `userId` FK nullable, `sessionToken` UK for guest cart, `updatedAt`) and items (`cartId` FK, `productVariantId` FK, `quantity` [Int]).
* **`WishlistItem`**: Customer wishlist (`userId` FK, `productVariantId` FK).
* **`Coupon`**: Configurable promos (`id` PK, `code` UK, `discountType` [`PERCENT` | `FIXED`], `valuePaise` [BIGINT], `maxDiscountPaise` [BIGINT], `minOrderPaise` [BIGINT], `usageLimit`, `perUserLimit`, `validFrom`, `validTo`, `isActive`).
* **`CouponRedemption`**: Redemption tracking (`id` PK, `couponId` FK, `userId` FK, `orderId` FK, `discountPaise` [BIGINT], `redeemedAt`).
* **`Review`**: Customer feedback (`id` PK, `productId` FK, `productVariantId` FK nullable, `userId` FK, `orderItemId` FK nullable, `rating` [Int 1-5], `title`, `body`, `isVerifiedPurchase` [Boolean], `status` [`PENDING` | `APPROVED` | `REJECTED`], `createdAt`).

### 2.7 Orders, Payments & MIRA Fulfilment
* **`Order`**: Master order (`id` PK, `orderNumber` UK, `userId` FK nullable, `status` [`PENDING_PAYMENT` | `CONFIRMED` | `PROCESSING` | `PARTIALLY_FULFILLED` | `FULFILLED` | `DELIVERED` | `CANCELLED`], `paymentMethod` [`RAZORPAY` | `COD`], `subtotalPaise` [BIGINT], `discountPaise` [BIGINT], `shippingChargePaise` [BIGINT], `taxTotalPaise` [BIGINT], `grandTotalPaise` [BIGINT], `shippingAddressSnapshot` [Json], `billingAddressSnapshot` [Json], `createdAt`).
* **`OrderItem`**: Line item (`id` PK, `orderId` FK, `productVariantId` FK, `productNameSnapshot`, `skuSnapshot`, `colourSnapshot`, `sizeSnapshot`, `hsnCodeSnapshot`, `quantity` [Int], `unitPricePaise` [BIGINT], `discountAllocatedPaise` [BIGINT], `unitManufacturingCostSnapshotPaise` [BIGINT, Admin Only], `lineTotalPaise` [BIGINT]).
* **`PaymentTransaction`**: Payment gateway attempt (`id` PK, `orderId` FK, `gateway` [`RAZORPAY` | `COD`], `gatewayOrderId`, `gatewayPaymentId` UK, `status` [`CREATED` | `AUTHORIZED` | `CAPTURED` | `FAILED` | `REFUNDED`], `amountPaise` [BIGINT], `gatewayFeePaise` [BIGINT, Admin Only], `idempotencyKey` UK, `rawPayload` [Json], `createdAt`).
* **`FulfilmentGroup`**: Dispatch package (`id` PK, `orderId` FK, `status` [`PENDING` | `PACKED` | `DISPATCHED` | `DELIVERED` | `CANCELLED` | `RTO`], `dispatchedAt`, `deliveredAt`).
* **`FulfilmentItem`**: Package-to-item allocation (`id` PK, `fulfilmentGroupId` FK, `orderItemId` FK, `quantity` [Int]).
* **`Shipment`**: Courier shipment (`id` PK, `fulfilmentGroupId` FK, `providerKey` [`mock` | `shiprocket`], `providerShipmentId`, `awbCode`, `courierName`, `labelUrl`, `trackingUrl`, `status` [NormalizedShipmentStatus], `actualShippingCostPaise` [BIGINT, Admin Only]).
* **`ShipmentEvent`**: Tracking event log (`id` PK, `shipmentId` FK, `externalEventId`, `status`, `location`, `description`, `timestamp`).
* **`WebhookEvent`**: Deduplication log (`id` PK, `provider`, `externalEventId` UK, `payloadHash`, `processedAt`, `status`).

### 2.8 Returns, Exchanges & Refunds
* **`ReturnRequest`**: Customer return/exchange (`id` PK, `orderId` FK, `type` [`RETURN` | `EXCHANGE`], `status` [`REQUESTED` | `APPROVED` | `PICKUP_SCHEDULED` | `RECEIVED` | `INSPECTED` | `COMPLETED` | `REJECTED`], `reason`, `createdAt`).
* **`ReturnItem`**: Returned items (`id` PK, `returnRequestId` FK, `orderItemId` FK, `quantity` [Int], `condition` [`UNWORN` | `DAMAGED` | `STAINED`], `restockDisposition` [`RESTOCK` | `QUARANTINE` | `SCRAP`]).
* **`ExchangeCase`**: Exchange coordinator (`id` PK, `returnRequestId` FK, `replacementOrderId` FK nullable).
* **`ExchangeItem`**: Exchange details (`id` PK, `exchangeCaseId` FK, `originalOrderItemId` FK, `replacementVariantId` FK, `quantity` [Int], `priceAdjustmentPaise` [BIGINT]).
* **`RefundTransaction`**: Refund record (`id` PK, `orderId` FK, `returnRequestId` FK nullable, `method` [`RAZORPAY_REFUND` | `BANK_TRANSFER`], `gatewayRefundId`, `amountPaise` [BIGINT], `status` [`PENDING` | `PROCESSED` | `FAILED`], `processedAt`).

### 2.9 GST, Invoicing & Internal Profitability
* **`TaxSettings`**: Configurable seller tax details (`id` PK, `legalName`, `tradeName`, `gstin`, `gstStateCode`, `stateSubdivisionCode`, `registeredAddress`, `pricesIncludeTax`, `invoicePrefix`, `creditNotePrefix`, `isActive`).
* **`TaxCategory` & `TaxRate`**: Configurable tax slabs (`taxCategoryId` FK, `hsnCode`, `thresholdPaise` [BIGINT], `rateBpsBelow` [Int], `rateBpsAbove` [Int]).
* **`InvoiceSequence`**: Transactional sequence locking (`financialYear`, `docType` [`INVOICE` | `CREDIT_NOTE`], `lastNumber` [Int]).
* **`OrderTaxSnapshot`**: Master order tax snapshot (`id` PK, `orderId` FK, `sellerGstin`, `sellerStateCode`, `placeOfSupplyStateCode`, `taxRegime` [`INTRA_STATE` | `INTER_STATE`], `taxableValuePaise` [BIGINT], `cgstPaise` [BIGINT], `sgstPaise` [BIGINT], `igstPaise` [BIGINT], `totalTaxPaise` [BIGINT]).
* **`OrderTaxLineSnapshot`**: Granular line-item tax snapshot (`id` PK, `orderTaxSnapshotId` FK, `orderItemId` FK, `hsnCode`, `taxableValuePaise` [BIGINT], `taxRateBps` [Int], `cgstPaise` [BIGINT], `sgstPaise` [BIGINT], `igstPaise` [BIGINT]).
* **`TaxInvoice` & `TaxInvoiceLine`**: Sequential legal tax invoices and line items with PDF URI.
* **`CreditNote`**: Partial or full refund tax reversal referencing `TaxInvoiceId`.
* **`OrderCostLedger`**: Admin unit economics (`orderId` FK, `grossSalesExclTaxPaise` [BIGINT], `discountsPaise` [BIGINT], `manufacturingCostSnapshotPaise` [BIGINT], `shippingCostActualPaise` [BIGINT], `packagingCostPaise` [BIGINT], `gatewayFeePaise` [BIGINT], `refundedAmountPaise` [BIGINT], `updatedAt`).
* **`AdminAuditLog`**: Audit trail (`id` PK, `userId` FK, `action`, `entityType`, `entityId`, `detailsJson`, `createdAt`).

---

## 3. Core Database Invariants & Constraints

1. **Atomic Stock Check & Reservation:**
   Available stock is strictly evaluated and reserved in a database transaction:
   ```sql
   UPDATE finished_goods_inventories
   SET reserved_qty = reserved_qty + :qty
   WHERE product_variant_id = :variantId
     AND (on_hand_qty - reserved_qty - held_qty) >= :qty;
   ```
2. **Quality Control Gating:**
   Garments completed by `ProductionBatch` cannot increment `FinishedGoodsInventory.on_hand_qty` until an approved `QualityInspection` record is created with `acceptedQty > 0`.
3. **Data Isolation (Security Rule):**
   Queries executing for storefront APIs, public routes, or Server Components must explicitly project customer-safe fields. Fields such as `unitManufacturingCostSnapshotPaise`, `ProductionCostRecord`, and `OrderCostLedger` are strictly excluded from public DTOs.
4. **Publishing Validation Constraints:**
   Before a product can transition from `DRAFT` to `ACTIVE`, the database/business layer verifies:
   - At least 1 uploaded primary image (`ProductImage.isPrimary = true`).
   - At least 1 active variant with a valid selling price (`ProductVariant.isActive = true AND sellingPricePaise > 0`).
   - Valid non-empty `shortDescription`, `fullDescription`, `categoryId`, and `hsnCode`.
