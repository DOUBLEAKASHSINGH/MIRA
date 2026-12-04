import assert from "node:assert/strict";
import test from "node:test";
import {
  allocateProportionally,
  applyBps,
  cmToInches,
  extractInclusiveTax,
  paiseToRupeesString,
  rupeesToPaiseBigInt,
} from "../lib/money";
import { formatPaiseToINR } from "../lib/utils";
import {
  ESSENTIALS_BELOW_THRESHOLD_PAISE,
  MIRA_PRICING_TIERS,
  classifyPricingTier,
} from "../lib/pricing/tiers";
import {
  isValidIndianPhone,
  isValidIndianPostalCode,
  resolveIndianState,
} from "../lib/utils/state";
import { calculateOrderTax, type TaxConfigRule } from "../lib/tax";
import { renderTaxInvoiceHtml } from "../lib/invoicing";
import { MockShippingProvider } from "../lib/shipping/mock-provider";
import { computeUnitEconomics } from "../lib/operations/profitability";
import {
  FIT_EASE_ORDER,
  FIT_EASE_PROFILES,
  getDefaultEaseNote,
  getMeasurementPointsForGroup,
} from "../lib/sizing/standards";

test("Money & Decimal.js integer paise arithmetic is deterministic", () => {
  const { taxableValuePaise, totalTaxPaise } = extractInclusiveTax(199000n, 1200);
  assert.equal(taxableValuePaise + totalTaxPaise, 199000n);
  assert.equal(taxableValuePaise, 177679n);
  assert.equal(totalTaxPaise, 21321n);

  assert.equal(applyBps(100000n, 500), 5000n);

  const shares = allocateProportionally(1000n, [100n, 200n, 300n]);
  assert.equal(
    shares.reduce((a, b) => a + b, 0n),
    1000n
  );

  assert.equal(cmToInches(56.0), 22.0);
});

test("Indian state-code contract separates ISO 3166-2 and 2-digit GST codes", () => {
  const dl = resolveIndianState({ stateSubdivisionCode: "IN-DL" });
  assert.equal(dl.gstStateCode, "07");
  assert.equal(dl.name, "Delhi");

  const mh = resolveIndianState({ gstStateCode: "27" });
  assert.equal(mh.stateSubdivisionCode, "IN-MH");
  assert.equal(mh.name, "Maharashtra");

  assert.equal(isValidIndianPostalCode("110020"), true);
  assert.equal(isValidIndianPostalCode("010020"), false);
  assert.equal(isValidIndianPhone("9876543210"), true);
  assert.equal(isValidIndianPhone("12345"), false);
});

test("GST engine computes intra-state CGST+SGST and inter-state IGST accurately", () => {
  const seller = {
    legalName: "MIRA Apparel Private Limited",
    tradeName: "MIRA",
    gstin: "07AABCM1234F1Z5",
    gstStateCode: "07",
    stateSubdivisionCode: "IN-DL",
    pricesIncludeTax: true,
  };

  const rules = new Map<string, TaxConfigRule>([
    [
      "6109",
      {
        hsnCode: "6109",
        thresholdPaise: 100000n, // ₹1,000
        rateBpsBelow: 500,      // 5%
        rateBpsAbove: 1200,     // 12%
      },
    ],
    [
      "6205",
      {
        hsnCode: "6205",
        thresholdPaise: 100000n,
        rateBpsBelow: 500,
        rateBpsAbove: 1200,
      },
    ],
  ]);

  // Intra-state (Delhi -> Delhi): ₹790 tee (5%) + ₹1,990 shirt (12%)
  const intra = calculateOrderTax({
    seller,
    placeOfSupplyGstStateCode: "07",
    lines: [
      { lineKey: "1", hsnCode: "6109", quantity: 1, unitPricePaise: 79000n, discountAllocatedPaise: 0n },
      { lineKey: "2", hsnCode: "6205", quantity: 1, unitPricePaise: 199000n, discountAllocatedPaise: 0n },
    ],
    taxRulesByHsn: rules,
  });

  assert.equal(intra.taxRegime, "INTRA_STATE");
  assert.equal(intra.igstPaise, 0n);
  assert.equal(intra.cgstPaise + intra.sgstPaise, intra.totalTaxPaise);
  assert.equal(intra.lines[0].taxRateBps, 500);
  assert.equal(intra.lines[1].taxRateBps, 1200);

  // Inter-state (Delhi -> Maharashtra)
  const inter = calculateOrderTax({
    seller,
    placeOfSupplyGstStateCode: "27",
    lines: [
      { lineKey: "2", hsnCode: "6205", quantity: 1, unitPricePaise: 199000n, discountAllocatedPaise: 0n },
    ],
    taxRulesByHsn: rules,
  });

  assert.equal(inter.taxRegime, "INTER_STATE");
  assert.equal(inter.cgstPaise, 0n);
  assert.equal(inter.sgstPaise, 0n);
  assert.equal(inter.igstPaise, inter.totalTaxPaise);
});

test("MockShippingProvider checks serviceability and generates AWB shipments", async () => {
  const provider = new MockShippingProvider();
  const serv = await provider.checkServiceability({
    pickupPostalCode: "110020",
    deliveryPostalCode: "400001",
    paymentMode: "PREPAID",
    weightGrams: 400,
  });
  assert.equal(serv.serviceable, true);
  assert.equal(serv.codSupported, true);
  assert.ok(serv.courierOptions.length > 0);

  const shp = await provider.createShipment({
    fulfilmentGroupId: "fg_123456",
    orderNumber: "MR-2612-001",
    pickupAddress: {
      name: "MIRA",
      phone: "9810011223",
      line1: "Okhla Phase III",
      city: "New Delhi",
      stateSubdivisionCode: "IN-DL",
      gstStateCode: "07",
      postalCode: "110020",
      countryCode: "IN",
    },
    deliveryAddress: {
      name: "Aarav",
      phone: "9876543210",
      line1: "Worli",
      city: "Mumbai",
      stateSubdivisionCode: "IN-MH",
      gstStateCode: "27",
      postalCode: "400018",
      countryCode: "IN",
    },
    parcel: { weightGrams: 400, lengthCm: 30, breadthCm: 22, heightCm: 3 },
    items: [{ skuCode: "MR-POP-OAT-M", name: "Poplin Shirt", quantity: 1, unitPricePaise: 199000n, hsnCode: "6205" }],
    paymentMode: "PREPAID",
    collectableAmountPaise: 0n,
  });

  assert.ok(shp.awbCode.startsWith("MIRA"));
  assert.equal(shp.status, "CREATED");
});

test("Unit economics computes net revenue, gross margin, and contribution margin", () => {
  const econ = computeUnitEconomics({
    grossSalesExclTaxPaise: 100000n,
    discountsPaise: 10000n,
    manufacturingCostSnapshotPaise: 36000n,
    shippingCostActualPaise: 7900n,
    packagingCostPaise: 3500n,
    gatewayFeePaise: 2000n,
    refundedAmountPaise: 0n,
  });

  assert.equal(econ.netRevenueExclTaxPaise, 90000n);
  assert.equal(econ.grossMarginPaise, 54000n);
  assert.equal(econ.grossMarginPercent, 60);
  assert.equal(econ.contributionMarginPaise, 40600n);
});

test("End-to-end customer journey calculations: Poplin Shirt (₹1,990), Size Guide cm/in, MIRA10, Maharashtra IGST & Tax Invoice HTML", () => {
  // 1. Finished garment cm -> in conversions for Relaxed Poplin Shirt M
  assert.equal(cmToInches(56.0), 22.0);
  assert.equal(cmToInches(75.0), 29.5);

  // 2. Price ₹1,990 (199000 paise), MIRA10 10% discount (19900 paise) -> Net ₹1,791 (179100 paise)
  const unitPrice = 199000n;
  const discount = applyBps(unitPrice, 1000);
  assert.equal(discount, 19900n);

  // 3. Inter-state IGST 12% for Maharashtra (27) from Delhi (07)
  const seller = {
    legalName: "MIRA Apparel Private Limited",
    tradeName: "MIRA",
    gstin: "07AABCM1234F1Z5",
    gstStateCode: "07",
    stateSubdivisionCode: "IN-DL",
    pricesIncludeTax: true,
  };
  const rules = new Map<string, TaxConfigRule>([
    ["6206", { hsnCode: "6206", thresholdPaise: 100000n, rateBpsBelow: 500, rateBpsAbove: 1200 }],
  ]);

  const tax = calculateOrderTax({
    seller,
    placeOfSupplyGstStateCode: "27",
    lines: [
      {
        lineKey: "line_poplin",
        hsnCode: "6206",
        quantity: 1,
        unitPricePaise: unitPrice,
        discountAllocatedPaise: discount,
      },
    ],
    taxRulesByHsn: rules,
  });

  assert.equal(tax.taxRegime, "INTER_STATE");
  assert.equal(tax.taxableValuePaise + tax.igstPaise, 179100n);
  assert.equal(tax.cgstPaise, 0n);
  assert.equal(tax.sgstPaise, 0n);

  // 4. GST Tax Invoice HTML attachment generation
  const html = renderTaxInvoiceHtml({
    invoice: {
      invoiceNumber: "MIRA-INV/2026-27/00001",
      issuedAt: new Date("2026-12-04T12:00:00Z"),
      sellerGstin: seller.gstin,
      buyerStateCode: "27",
      taxRegime: tax.taxRegime,
      taxableValuePaise: tax.taxableValuePaise,
      cgstPaise: tax.cgstPaise,
      sgstPaise: tax.sgstPaise,
      igstPaise: tax.igstPaise,
      grandTotalPaise: 179100n,
      lines: [
        {
          description: "Relaxed Poplin Shirt (Warm Oat / M)",
          hsnCode: "6206",
          quantity: 1,
          taxableValuePaise: tax.taxableValuePaise,
          taxRateBps: 1200,
          cgstPaise: 0n,
          sgstPaise: 0n,
          igstPaise: tax.igstPaise,
          lineTotalPaise: 179100n,
        },
      ],
    },
    orderNumber: "MR-2612-JRN001",
    sellerLegalName: seller.legalName,
    sellerAddressLine: "Okhla Phase III, New Delhi 110020",
    shippingAddress: {
      recipientName: "Aarav Sharma",
      line1: "Flat 402, Sea Green Apartments",
      city: "Mumbai",
      postalCode: "400018",
      gstStateCode: "27",
    },
  });

  assert.ok(html.includes("MIRA-INV/2026-27/00001"));
  assert.ok(html.includes("Relaxed Poplin Shirt"));
  assert.ok(html.includes("INTER_STATE"));
});

test("Admin operational journey: QC tolerance gate (±0.75 cm) and restocked refund unit economics", () => {
  // 1. QC Inspection Gate: 50 inspected -> 48 accepted, 2 rejected
  const inspected = 50;
  const accepted = 48;
  const rejected = 2;
  assert.equal(accepted + rejected, inspected);

  const checkMeasurement = (expected: number, actual: number, tol = 0.75) =>
    Math.abs(actual - expected) <= tol ? "PASS" : "FAIL";
  assert.equal(checkMeasurement(56.0, 56.2), "PASS");
  assert.equal(checkMeasurement(75.0, 75.5), "PASS");
  assert.equal(checkMeasurement(56.0, 57.1), "FAIL");

  // 2. Return & Refund updates OrderCostLedger tax-exclusively
  const preRefund = computeUnitEconomics({
    grossSalesExclTaxPaise: 177679n,
    discountsPaise: 0n,
    manufacturingCostSnapshotPaise: 79600n,
    shippingCostActualPaise: 7900n,
    packagingCostPaise: 3500n,
    gatewayFeePaise: 3980n,
    refundedAmountPaise: 0n,
  });
  assert.equal(preRefund.netRevenueExclTaxPaise, 177679n);

  // Full refund + unworn RESTOCK restores COGS snapshot
  const postRestockedRefund = computeUnitEconomics({
    grossSalesExclTaxPaise: 177679n,
    discountsPaise: 0n,
    manufacturingCostSnapshotPaise: 0n,
    shippingCostActualPaise: 7900n,
    packagingCostPaise: 3500n,
    gatewayFeePaise: 3980n,
    refundedAmountPaise: 177679n,
  });
  assert.equal(postRestockedRefund.netRevenueExclTaxPaise, 0n);
  assert.equal(postRestockedRefund.contributionMarginPaise, -15380n);
});

test("Indian sizing engine defines garment-specific points, cm-to-in conversion, and fit ease profiles", () => {
  const shirtKeys = getMeasurementPointsForGroup("SHIRTS").map((m) => m.key);
  assert.deepEqual(shirtKeys, [
    "CHEST_CIRCUMFERENCE",
    "SHOULDER_WIDTH",
    "GARMENT_LENGTH",
    "SLEEVE_LENGTH",
    "COLLAR",
  ]);

  const trouserKeys = getMeasurementPointsForGroup("TROUSERS").map((m) => m.key);
  assert.deepEqual(trouserKeys, [
    "WAIST",
    "HIP",
    "FRONT_RISE",
    "THIGH",
    "INSEAM",
    "LEG_OPENING",
  ]);

  const dressKeys = getMeasurementPointsForGroup("DRESSES").map((m) => m.key);
  assert.deepEqual(dressKeys, [
    "BUST",
    "DRESS_WAIST",
    "DRESS_HIP",
    "DRESS_LENGTH",
  ]);

  // Flat-laid cm -> in conversion for shirt length, trouser waist, and dress length
  assert.equal(cmToInches(75.0), 29.5);
  assert.equal(cmToInches(42.5), 16.7);
  assert.equal(cmToInches(122.0), 48.0);

  // Intended ease communication for all 4 fit cuts
  for (const label of FIT_EASE_ORDER) {
    const profile = FIT_EASE_PROFILES[label];
    assert.ok(profile.easeRangeCm.includes("cm"));
    assert.ok(getDefaultEaseNote(label).includes(profile.shortTag));
  }
});

test("Accessible tiered pricing spectrum enforces BigInt paise storage and zero float drift", () => {
  // All 3 tiers present and ordered
  assert.equal(MIRA_PRICING_TIERS.length, 3);
  assert.equal(MIRA_PRICING_TIERS[0].minPaise, 79000n);
  assert.equal(MIRA_PRICING_TIERS[0].maxPaise, 189000n);
  assert.ok(MIRA_PRICING_TIERS[0].maxPaise < ESSENTIALS_BELOW_THRESHOLD_PAISE);
  assert.equal(MIRA_PRICING_TIERS[1].minPaise, 199000n);
  assert.equal(MIRA_PRICING_TIERS[1].maxPaise, 349000n);
  assert.equal(MIRA_PRICING_TIERS[2].minPaise, 349000n);
  assert.equal(MIRA_PRICING_TIERS[2].maxPaise, 549000n);

  // Sample tier classification
  assert.equal(classifyPricingTier(79000n).code, "ESSENTIALS");
  assert.equal(classifyPricingTier(149000n).code, "ESSENTIALS");
  assert.equal(classifyPricingTier(199000n).code, "CORE_CONTEMPORARY");
  assert.equal(classifyPricingTier(349000n).code, "CORE_CONTEMPORARY");
  assert.equal(classifyPricingTier(429000n).code, "ELEVATED_CAPSULE");
  assert.equal(classifyPricingTier(549000n).code, "ELEVATED_CAPSULE");

  // IEEE-754 classic bug guard: 19.99 * 100 === 1998.9999999999998 in float math; Decimal returns exact 1999n
  assert.equal(rupeesToPaiseBigInt("19.99"), 1999n);
  assert.equal(rupeesToPaiseBigInt("1990"), 199000n);
  assert.equal(paiseToRupeesString(199000n, 0), "1990");
  assert.equal(formatPaiseToINR(199000n), "₹1,990");
  assert.equal(formatPaiseToINR(549000n), "₹5,490");
});
