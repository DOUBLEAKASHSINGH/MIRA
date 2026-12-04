import { PaymentMethod } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { allocateProportionally, toSafePaiseNumber } from "@/lib/money";
import { formatPaiseToINR } from "@/lib/utils";
import { getShippingProvider } from "@/lib/shipping";
import { calculateOrderTax, loadTaxConfiguration } from "@/lib/tax";
import { issueTaxInvoiceForOrder } from "@/lib/invoicing";
import {
  isValidIndianPhone,
  isValidIndianPostalCode,
  resolveIndianState,
} from "@/lib/utils/state";
import {
  evaluateCouponDiscount,
  FREE_SHIPPING_THRESHOLD_PAISE,
} from "./cart.service";
import { reserveVariantStockAtomic } from "./inventory.service";

export const COD_MAX_ORDER_PAISE = 350000n; // ₹3,500 COD eligibility cap
export const COD_SURCHARGE_PAISE = 4900n;   // ₹49 COD handling fee
export const MIRA_PICKUP_POSTAL_CODE = "110020"; // Okhla Industrial Estate, New Delhi

export interface DeliveryAddressPayload {
  recipientName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  stateSubdivisionCode: string;
  gstStateCode?: string;
  postalCode: string;
}

export async function calculateCheckoutQuote(params: {
  cartId: string;
  deliveryPostalCode: string;
  stateSubdivisionCode: string;
  paymentMethod?: PaymentMethod;
  userId?: string | null;
}) {
  if (!isValidIndianPostalCode(params.deliveryPostalCode)) {
    throw new Error("Please enter a valid 6-digit Indian PIN code.");
  }

  const state = resolveIndianState({
    stateSubdivisionCode: params.stateSubdivisionCode,
  });

  const cart = await prisma.cart.findUnique({
    where: { id: params.cartId },
    include: {
      items: {
        include: {
          productVariant: {
            include: {
              size: true,
              product: true,
            },
          },
        },
      },
    },
  });

  if (!cart || cart.items.length === 0) {
    throw new Error("Your shopping bag is empty.");
  }

  const lineWeights: bigint[] = [];
  let subtotalPaise = 0n;
  let totalWeightGrams = 0;

  for (const item of cart.items) {
    const lineGross =
      item.productVariant.sellingPricePaise * BigInt(item.quantity);
    lineWeights.push(lineGross);
    subtotalPaise += lineGross;
    totalWeightGrams += item.productVariant.product.weightGrams * item.quantity;
  }

  let discountPaise = 0n;
  let couponId: string | undefined;
  if (cart.couponCode) {
    const couponCheck = await evaluateCouponDiscount({
      code: cart.couponCode,
      subtotalPaise,
      userId: params.userId || cart.userId,
    });
    if (couponCheck.valid) {
      discountPaise = couponCheck.discountPaise;
      couponId = couponCheck.couponId;
    }
  }

  const allocatedDiscounts = allocateProportionally(discountPaise, lineWeights);
  const netItemsTotalPaise = subtotalPaise - discountPaise;

  const paymentMode = params.paymentMethod === "COD" ? "COD" : "PREPAID";
  const shippingProvider = getShippingProvider();
  const serviceability = await shippingProvider.checkServiceability({
    pickupPostalCode: MIRA_PICKUP_POSTAL_CODE,
    deliveryPostalCode: params.deliveryPostalCode,
    paymentMode,
    weightGrams: Math.max(200, totalWeightGrams),
  });

  if (!serviceability.serviceable) {
    throw new Error(
      `Delivery is not currently available to PIN code ${params.deliveryPostalCode}.`
    );
  }

  const qualifiesFreeShipping =
    netItemsTotalPaise >= BigInt(FREE_SHIPPING_THRESHOLD_PAISE);
  const baseShippingPaise = qualifiesFreeShipping
    ? 0n
    : serviceability.courierOptions[0]?.ratePaise ?? 9900n;
  const codFeePaise = paymentMode === "COD" ? COD_SURCHARGE_PAISE : 0n;
  const shippingChargePaise = baseShippingPaise + codFeePaise;

  const codEligible =
    serviceability.codSupported && netItemsTotalPaise <= COD_MAX_ORDER_PAISE;

  const taxConfig = await loadTaxConfiguration(prisma);
  const taxResult = calculateOrderTax({
    seller: taxConfig.seller,
    placeOfSupplyGstStateCode: state.gstStateCode,
    lines: cart.items.map((item, idx) => ({
      lineKey: item.id,
      hsnCode: item.productVariant.product.hsnCode,
      quantity: item.quantity,
      unitPricePaise: item.productVariant.sellingPricePaise,
      discountAllocatedPaise: allocatedDiscounts[idx] ?? 0n,
    })),
    taxRulesByHsn: taxConfig.taxRulesByHsn,
    fallbackRule: taxConfig.fallbackRule,
  });

  const grandTotalPaise =
    (taxConfig.seller.pricesIncludeTax
      ? netItemsTotalPaise
      : taxResult.taxableValuePaise + taxResult.totalTaxPaise) +
    shippingChargePaise;

  return {
    cart,
    state,
    couponId,
    allocatedDiscounts,
    subtotalPaise: toSafePaiseNumber(subtotalPaise),
    discountPaise: toSafePaiseNumber(discountPaise),
    shippingChargePaise: toSafePaiseNumber(shippingChargePaise),
    grandTotalPaise: toSafePaiseNumber(grandTotalPaise),
    codEligible,
    codMaxOrderPaise: toSafePaiseNumber(COD_MAX_ORDER_PAISE),
    serviceability: {
      estimatedDaysMin: serviceability.estimatedDaysMin,
      estimatedDaysMax: serviceability.estimatedDaysMax,
      courierOptions: serviceability.courierOptions.map((c) => ({
        ...c,
        ratePaise: toSafePaiseNumber(c.ratePaise),
      })),
    },
    taxBreakdown: {
      sellerGstin: taxResult.sellerGstin,
      sellerStateCode: taxResult.sellerStateCode,
      placeOfSupplyStateCode: taxResult.placeOfSupplyStateCode,
      taxRegime: taxResult.taxRegime,
      taxableValuePaise: toSafePaiseNumber(taxResult.taxableValuePaise),
      cgstPaise: toSafePaiseNumber(taxResult.cgstPaise),
      sgstPaise: toSafePaiseNumber(taxResult.sgstPaise),
      igstPaise: toSafePaiseNumber(taxResult.igstPaise),
      totalTaxPaise: toSafePaiseNumber(taxResult.totalTaxPaise),
      lines: taxResult.lines,
    },
  };
}

export async function createOrderAtomic(params: {
  cartId: string;
  userId?: string | null;
  guestEmail?: string | null;
  deliveryAddress: DeliveryAddressPayload;
  paymentMethod: PaymentMethod;
  idempotencyKey?: string | null;
}) {
  if (params.idempotencyKey) {
    const existingTx = await prisma.paymentTransaction.findUnique({
      where: { idempotencyKey: params.idempotencyKey },
      include: { order: { include: { items: true } } },
    });
    if (existingTx?.order) {
      return existingTx.order;
    }
  }

  if (!isValidIndianPhone(params.deliveryAddress.phone)) {
    throw new Error("Please enter a valid 10-digit Indian mobile number.");
  }
  if (!isValidIndianPostalCode(params.deliveryAddress.postalCode)) {
    throw new Error("Please enter a valid 6-digit Indian PIN code.");
  }

  const quote = await calculateCheckoutQuote({
    cartId: params.cartId,
    deliveryPostalCode: params.deliveryAddress.postalCode,
    stateSubdivisionCode: params.deliveryAddress.stateSubdivisionCode,
    paymentMethod: params.paymentMethod,
    userId: params.userId,
  });

  if (params.paymentMethod === "COD" && !quote.codEligible) {
    throw new Error(
      `Cash on Delivery is unavailable for this PIN code or orders above ${formatPaiseToINR(COD_MAX_ORDER_PAISE)}.`
    );
  }

  const orderNumber = `MR-${new Date().getFullYear().toString().slice(-2)}${String(
    new Date().getMonth() + 1
  ).padStart(2, "0")}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;

  const addressSnapshot = {
    recipientName: params.deliveryAddress.recipientName,
    phone: params.deliveryAddress.phone.replace(/\D/g, "").slice(-10),
    line1: params.deliveryAddress.line1,
    line2: params.deliveryAddress.line2 || "",
    city: params.deliveryAddress.city,
    stateName: quote.state.name,
    stateSubdivisionCode: quote.state.stateSubdivisionCode,
    gstStateCode: quote.state.gstStateCode,
    postalCode: params.deliveryAddress.postalCode.trim(),
    countryCode: "IN",
  };

  const createdOrder = await prisma.$transaction(async (tx) => {
    // 1. Fetch latest batch cost snapshot per variant for admin cost ledger (never leaked to customer)
    const variantCostMap = new Map<string, bigint>();
    for (const item of quote.cart.items) {
      const latestBatch = await tx.productionBatch.findFirst({
        where: { productVariantId: item.productVariantId, status: "COMPLETED" },
        orderBy: { completedAt: "desc" },
        include: { costRecords: true },
      });
      if (latestBatch && latestBatch.actualQty > 0) {
        const totalBatchCost = latestBatch.costRecords.reduce(
          (sum, c) => sum + c.amountPaise,
          0n
        );
        variantCostMap.set(
          item.productVariantId,
          totalBatchCost / BigInt(latestBatch.actualQty)
        );
      } else {
        // Fallback conservative internal production cost estimate (42% of selling price)
        variantCostMap.set(
          item.productVariantId,
          (item.productVariant.sellingPricePaise * 42n) / 100n
        );
      }
    }

    // 2. Atomically reserve SKU stock inside the transaction
    for (const item of quote.cart.items) {
      await reserveVariantStockAtomic(tx, {
        productVariantId: item.productVariantId,
        skuCode: item.productVariant.skuCode,
        quantity: item.quantity,
        referenceId: orderNumber,
      });
    }

    const initialStatus =
      params.paymentMethod === "COD" ? "CONFIRMED" : "PENDING_PAYMENT";

    // 3. Create Master Order + Line Items
    const order = await tx.order.create({
      data: {
        orderNumber,
        userId: params.userId || null,
        guestEmail: params.guestEmail || null,
        status: initialStatus,
        paymentMethod: params.paymentMethod,
        subtotalPaise: BigInt(quote.subtotalPaise),
        discountPaise: BigInt(quote.discountPaise),
        shippingChargePaise: BigInt(quote.shippingChargePaise),
        taxTotalPaise: BigInt(quote.taxBreakdown.totalTaxPaise),
        grandTotalPaise: BigInt(quote.grandTotalPaise),
        shippingAddressSnapshot: addressSnapshot,
        billingAddressSnapshot: addressSnapshot,
        items: {
          create: quote.cart.items.map((item, idx) => {
            const discountAllocated = quote.allocatedDiscounts[idx] ?? 0n;
            const gross = item.productVariant.sellingPricePaise * BigInt(item.quantity);
            const lineTotal = gross - discountAllocated;
            return {
              productVariantId: item.productVariantId,
              productNameSnapshot: item.productVariant.product.name,
              skuSnapshot: item.productVariant.skuCode,
              colourSnapshot: item.productVariant.colour,
              sizeSnapshot: item.productVariant.size.label,
              hsnCodeSnapshot: item.productVariant.product.hsnCode,
              quantity: item.quantity,
              unitPricePaise: item.productVariant.sellingPricePaise,
              discountAllocatedPaise: discountAllocated,
              unitManufacturingCostSnapshotPaise:
                variantCostMap.get(item.productVariantId) ?? 0n,
              lineTotalPaise: lineTotal,
            };
          }),
        },
      },
      include: { items: true },
    });

    // 4. Freeze immutable GST Tax Snapshots
    const itemByVariantIdx = quote.cart.items.map((_, idx) => order.items[idx]);
    await tx.orderTaxSnapshot.create({
      data: {
        orderId: order.id,
        sellerGstin: quote.taxBreakdown.sellerGstin,
        sellerStateCode: quote.taxBreakdown.sellerStateCode,
        placeOfSupplyStateCode: quote.taxBreakdown.placeOfSupplyStateCode,
        taxRegime: quote.taxBreakdown.taxRegime,
        taxableValuePaise: BigInt(quote.taxBreakdown.taxableValuePaise),
        cgstPaise: BigInt(quote.taxBreakdown.cgstPaise),
        sgstPaise: BigInt(quote.taxBreakdown.sgstPaise),
        igstPaise: BigInt(quote.taxBreakdown.igstPaise),
        totalTaxPaise: BigInt(quote.taxBreakdown.totalTaxPaise),
        lines: {
          create: quote.taxBreakdown.lines.map((tl, idx) => ({
            orderItemId: itemByVariantIdx[idx].id,
            hsnCode: tl.hsnCode,
            taxableValuePaise: tl.taxableValuePaise,
            taxRateBps: tl.taxRateBps,
            cgstPaise: tl.cgstPaise,
            sgstPaise: tl.sgstPaise,
            igstPaise: tl.igstPaise,
          })),
        },
      },
    });

    // 5. Create PaymentTransaction
    await tx.paymentTransaction.create({
      data: {
        orderId: order.id,
        gateway: params.paymentMethod,
        status: "CREATED",
        amountPaise: BigInt(quote.grandTotalPaise),
        gatewayFeePaise:
          params.paymentMethod === "RAZORPAY"
            ? (BigInt(quote.grandTotalPaise) * 200n) / 10000n // est. 2% Razorpay MDR
            : 0n,
        idempotencyKey: params.idempotencyKey || `pay_init_${order.orderNumber}`,
      },
    });

    // 6. Create MIRA FulfilmentGroup + FulfilmentItems
    await tx.fulfilmentGroup.create({
      data: {
        orderId: order.id,
        status: "PENDING",
        items: {
          create: order.items.map((oi) => ({
            orderItemId: oi.id,
            quantity: oi.quantity,
          })),
        },
      },
    });

    // 7. Create CouponRedemption if promo applied
    if (quote.couponId && quote.discountPaise > 0) {
      await tx.couponRedemption.create({
        data: {
          couponId: quote.couponId,
          userId: params.userId || null,
          orderId: order.id,
          discountPaise: BigInt(quote.discountPaise),
        },
      });
    }

    // 8. Create Admin-Only Unit Economics Cost Ledger
    const totalMfgCost = order.items.reduce(
      (sum, oi) =>
        sum + oi.unitManufacturingCostSnapshotPaise * BigInt(oi.quantity),
      0n
    );
    await tx.orderCostLedger.create({
      data: {
        orderId: order.id,
        grossSalesExclTaxPaise: BigInt(quote.taxBreakdown.taxableValuePaise),
        discountsPaise: BigInt(quote.discountPaise),
        manufacturingCostSnapshotPaise: totalMfgCost,
        shippingCostActualPaise: BigInt(quote.shippingChargePaise > 0 ? quote.shippingChargePaise : 7900),
        packagingCostPaise: 3500n, // ₹35 eco garment packaging
        gatewayFeePaise:
          params.paymentMethod === "RAZORPAY"
            ? (BigInt(quote.grandTotalPaise) * 200n) / 10000n
            : 0n,
        isEstimated: true,
      },
    });

    // 9. For COD orders, immediately issue sequential GST TaxInvoice & clear cart
    if (params.paymentMethod === "COD") {
      await issueTaxInvoiceForOrder(tx, order.id);
      await tx.cartItem.deleteMany({ where: { cartId: quote.cart.id } });
      await tx.cart.update({
        where: { id: quote.cart.id },
        data: { couponCode: null },
      });
    }

    return order;
  });

  return createdOrder;
}
