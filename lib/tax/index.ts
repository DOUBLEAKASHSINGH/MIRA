import Decimal from "decimal.js";
import type { PrismaClient, TaxRegime } from "@prisma/client";
import { applyBps, extractInclusiveTax } from "@/lib/money";

export interface TaxConfigRule {
  hsnCode: string;
  thresholdPaise: bigint;
  rateBpsBelow: number;
  rateBpsAbove: number;
}

export interface SellerTaxProfile {
  legalName: string;
  tradeName: string;
  gstin: string;
  gstStateCode: string;
  stateSubdivisionCode: string;
  pricesIncludeTax: boolean;
}

export interface TaxableLineInput {
  lineKey: string;
  hsnCode: string;
  quantity: number;
  unitPricePaise: bigint;
  discountAllocatedPaise: bigint;
}

export interface ComputedTaxLine {
  lineKey: string;
  hsnCode: string;
  taxableValuePaise: bigint;
  taxRateBps: number;
  cgstPaise: bigint;
  sgstPaise: bigint;
  igstPaise: bigint;
  totalTaxPaise: bigint;
  grossLineTotalPaise: bigint;
}

export interface ComputedOrderTax {
  sellerGstin: string;
  sellerStateCode: string;
  placeOfSupplyStateCode: string;
  taxRegime: TaxRegime;
  taxableValuePaise: bigint;
  cgstPaise: bigint;
  sgstPaise: bigint;
  igstPaise: bigint;
  totalTaxPaise: bigint;
  lines: ComputedTaxLine[];
}

export function determineTaxRegime(
  sellerGstStateCode: string,
  placeOfSupplyGstStateCode: string
): TaxRegime {
  return sellerGstStateCode.trim().padStart(2, "0") ===
    placeOfSupplyGstStateCode.trim().padStart(2, "0")
    ? "INTRA_STATE"
    : "INTER_STATE";
}

/**
 * Splits a tax amount evenly into CGST and SGST for intra-state supply, or assigns 100% to IGST.
 */
export function splitGstAmount(
  totalTaxPaise: bigint,
  regime: TaxRegime
): { cgstPaise: bigint; sgstPaise: bigint; igstPaise: bigint } {
  if (regime === "INTER_STATE") {
    return { cgstPaise: 0n, sgstPaise: 0n, igstPaise: totalTaxPaise };
  }
  const half = new Decimal(totalTaxPaise.toString())
    .div(2)
    .toDecimalPlaces(0, Decimal.ROUND_HALF_UP);
  const cgstPaise = BigInt(half.toFixed(0));
  const sgstPaise = totalTaxPaise - cgstPaise;
  return { cgstPaise, sgstPaise, igstPaise: 0n };
}

/**
 * Pure deterministic GST computation engine.
 * Tax slabs are always supplied from configurable TaxRate records (never hardcoded in UI).
 */
export function calculateOrderTax(params: {
  seller: SellerTaxProfile;
  placeOfSupplyGstStateCode: string;
  lines: TaxableLineInput[];
  taxRulesByHsn: Map<string, TaxConfigRule>;
  fallbackRule?: TaxConfigRule;
}): ComputedOrderTax {
  const regime = determineTaxRegime(
    params.seller.gstStateCode,
    params.placeOfSupplyGstStateCode
  );

  const computedLines: ComputedTaxLine[] = params.lines.map((line) => {
    const netLinePaise =
      line.unitPricePaise * BigInt(line.quantity) - line.discountAllocatedPaise;
    const safeNet = netLinePaise > 0n ? netLinePaise : 0n;
    const perUnitEffectivePaise =
      line.quantity > 0 ? safeNet / BigInt(line.quantity) : 0n;

    const rule =
      params.taxRulesByHsn.get(line.hsnCode) || params.fallbackRule;
    if (!rule) {
      throw new Error(`No configurable TaxRate found for HSN code: ${line.hsnCode}`);
    }

    const rateBps =
      perUnitEffectivePaise <= rule.thresholdPaise
        ? rule.rateBpsBelow
        : rule.rateBpsAbove;

    let taxableValuePaise: bigint;
    let totalTaxPaise: bigint;
    let grossLineTotalPaise: bigint;

    if (params.seller.pricesIncludeTax) {
      const extracted = extractInclusiveTax(safeNet, rateBps);
      taxableValuePaise = extracted.taxableValuePaise;
      totalTaxPaise = extracted.totalTaxPaise;
      grossLineTotalPaise = safeNet;
    } else {
      taxableValuePaise = safeNet;
      totalTaxPaise = applyBps(safeNet, rateBps);
      grossLineTotalPaise = taxableValuePaise + totalTaxPaise;
    }

    const split = splitGstAmount(totalTaxPaise, regime);
    return {
      lineKey: line.lineKey,
      hsnCode: line.hsnCode,
      taxableValuePaise,
      taxRateBps: rateBps,
      cgstPaise: split.cgstPaise,
      sgstPaise: split.sgstPaise,
      igstPaise: split.igstPaise,
      totalTaxPaise,
      grossLineTotalPaise,
    };
  });

  const totals = computedLines.reduce(
    (acc, l) => ({
      taxableValuePaise: acc.taxableValuePaise + l.taxableValuePaise,
      cgstPaise: acc.cgstPaise + l.cgstPaise,
      sgstPaise: acc.sgstPaise + l.sgstPaise,
      igstPaise: acc.igstPaise + l.igstPaise,
      totalTaxPaise: acc.totalTaxPaise + l.totalTaxPaise,
    }),
    {
      taxableValuePaise: 0n,
      cgstPaise: 0n,
      sgstPaise: 0n,
      igstPaise: 0n,
      totalTaxPaise: 0n,
    }
  );

  return {
    sellerGstin: params.seller.gstin,
    sellerStateCode: params.seller.gstStateCode,
    placeOfSupplyStateCode: params.placeOfSupplyGstStateCode.padStart(2, "0"),
    taxRegime: regime,
    ...totals,
    lines: computedLines,
  };
}

/**
 * Loads active seller TaxSettings and configurable TaxRates from PostgreSQL.
 */
export async function loadTaxConfiguration(db: PrismaClient) {
  const settings = await db.taxSettings.findFirst({
    where: { isActive: true },
  });

  if (!settings) {
    throw new Error(
      "Active TaxSettings record missing. Run seed or configure Seller GST details in /admin/settings/tax."
    );
  }

  const rates = await db.taxRate.findMany();
  const taxRulesByHsn = new Map<string, TaxConfigRule>();
  for (const r of rates) {
    if (!taxRulesByHsn.has(r.hsnCode)) {
      taxRulesByHsn.set(r.hsnCode, {
        hsnCode: r.hsnCode,
        thresholdPaise: r.thresholdPaise,
        rateBpsBelow: r.rateBpsBelow,
        rateBpsAbove: r.rateBpsAbove,
      });
    }
  }

  const fallbackRule = taxRulesByHsn.values().next().value;

  return {
    seller: {
      legalName: settings.legalName,
      tradeName: settings.tradeName,
      gstin: settings.gstin,
      gstStateCode: settings.gstStateCode,
      stateSubdivisionCode: settings.stateSubdivisionCode,
      pricesIncludeTax: settings.pricesIncludeTax,
    } satisfies SellerTaxProfile,
    taxRulesByHsn,
    fallbackRule,
    settings,
  };
}
