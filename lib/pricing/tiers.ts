import { formatPaiseToINR } from "@/lib/utils";

export type PricingTierCode =
  | "ESSENTIALS"
  | "CORE_CONTEMPORARY"
  | "ELEVATED_CAPSULE";

export interface PricingTierDefinition {
  code: PricingTierCode;
  tierNumber: string;
  title: string;
  tierLabel: string;
  filterLabel: string;
  minPaise: bigint;
  maxPaise: bigint;
  purpose: string;
  examplesSummary: string;
}

/**
 * Authoritative MIRA 3-tier accessible contemporary pricing spectrum.
 * All bounds are stored strictly as signed BIGINT integer paise.
 */
export const MIRA_PRICING_TIERS: PricingTierDefinition[] = [
  {
    code: "ESSENTIALS",
    tierNumber: "Tier 01",
    title: "Accessible Essentials",
    tierLabel: "Tier 01 · ₹790 – ₹1,890",
    filterLabel: "Essentials (₹790 – ₹1,890)",
    minPaise: 79000n,
    maxPaise: 189000n,
    purpose: "High-volume entry point; all launch sample basics priced below ₹2,000.",
    examplesSummary:
      "Combed cotton tees (₹790), pocket tees (₹890), micro-rib tops (₹790) & knit polos (₹1,490).",
  },
  {
    code: "CORE_CONTEMPORARY",
    tierNumber: "Tier 02",
    title: "Core Contemporary",
    tierLabel: "Tier 02 · ₹1,990 – ₹3,490",
    filterLabel: "Core Contemporary (₹1,990 – ₹3,490)",
    minPaise: 199000n,
    maxPaise: 349000n,
    purpose: "The brand's signature aesthetic and staple separates.",
    examplesSummary:
      "Relaxed poplin shirts (₹1,990), Oxford shirts (₹2,490), linen chinos (₹2,990) & wide pleat trousers (₹3,490).",
  },
  {
    code: "ELEVATED_CAPSULE",
    tierNumber: "Tier 03",
    title: "Elevated Capsule & Sets",
    tierLabel: "Tier 03 · ₹3,490 – ₹5,490",
    filterLabel: "Elevated Capsule (₹3,490 – ₹5,490)",
    minPaise: 349000n,
    maxPaise: 549000n,
    purpose: "Elevated craftsmanship anchors; special occasion pieces.",
    examplesSummary:
      "Structured overshirts (₹4,290), artisan co-ords (₹4,890), tailored blazers & trench coats (₹5,490).",
  },
];

export const ESSENTIALS_BELOW_THRESHOLD_PAISE = 200000n; // ₹2,000 strict ceiling for essentials

export function classifyPricingTier(pricePaise: bigint | number): {
  code: PricingTierCode | "OUT_OF_SPECTRUM";
  shortLabel: string;
  tierLabel: string;
} {
  const paise = BigInt(pricePaise);
  if (paise >= 79000n && paise <= 189000n) {
    return {
      code: "ESSENTIALS",
      shortLabel: "Tier 1 · Essentials",
      tierLabel: MIRA_PRICING_TIERS[0].tierLabel,
    };
  }
  if (paise >= 189001n && paise <= 349000n) {
    return {
      code: "CORE_CONTEMPORARY",
      shortLabel: "Tier 2 · Core Contemporary",
      tierLabel: MIRA_PRICING_TIERS[1].tierLabel,
    };
  }
  if (paise >= 349001n && paise <= 549000n) {
    return {
      code: "ELEVATED_CAPSULE",
      shortLabel: "Tier 3 · Elevated Capsule",
      tierLabel: MIRA_PRICING_TIERS[2].tierLabel,
    };
  }
  return {
    code: "OUT_OF_SPECTRUM",
    shortLabel: `Custom (${formatPaiseToINR(paise)})`,
    tierLabel: "Custom Pricing",
  };
}
