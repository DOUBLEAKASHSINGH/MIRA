import Decimal from "decimal.js";

/**
 * ADMIN-ONLY Unit Economics & Cost Ledger Calculator.
 * NEVER import or return these projections in customer storefront routes or public APIs.
 */
export interface LedgerMetricsInput {
  grossSalesExclTaxPaise: bigint;
  discountsPaise: bigint;
  manufacturingCostSnapshotPaise: bigint;
  shippingCostActualPaise: bigint;
  packagingCostPaise: bigint;
  gatewayFeePaise: bigint;
  refundedAmountPaise: bigint;
}

export interface ComputedUnitEconomics {
  netRevenueExclTaxPaise: bigint;
  grossMarginPaise: bigint;
  grossMarginPercent: number;
  contributionMarginPaise: bigint;
  contributionMarginPercent: number;
}

export function computeUnitEconomics(input: LedgerMetricsInput): ComputedUnitEconomics {
  const netRevenueExclTaxPaise =
    input.grossSalesExclTaxPaise - input.discountsPaise - input.refundedAmountPaise;
  const grossMarginPaise =
    netRevenueExclTaxPaise - input.manufacturingCostSnapshotPaise;
  const contributionMarginPaise =
    grossMarginPaise -
    input.shippingCostActualPaise -
    input.packagingCostPaise -
    input.gatewayFeePaise;

  const netDec = new Decimal(netRevenueExclTaxPaise.toString());
  const grossMarginPercent = netDec.gt(0)
    ? Number(
        new Decimal(grossMarginPaise.toString())
          .div(netDec)
          .mul(100)
          .toDecimalPlaces(1, Decimal.ROUND_HALF_UP)
          .toFixed(1)
      )
    : 0;

  const contributionMarginPercent = netDec.gt(0)
    ? Number(
        new Decimal(contributionMarginPaise.toString())
          .div(netDec)
          .mul(100)
          .toDecimalPlaces(1, Decimal.ROUND_HALF_UP)
          .toFixed(1)
      )
    : 0;

  return {
    netRevenueExclTaxPaise,
    grossMarginPaise,
    grossMarginPercent,
    contributionMarginPaise,
    contributionMarginPercent,
  };
}
