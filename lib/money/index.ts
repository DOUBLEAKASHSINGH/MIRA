import Decimal from "decimal.js";

// Configure deterministic half-up rounding for all MIRA financial & tax calculations
Decimal.set({
  precision: 28,
  rounding: Decimal.ROUND_HALF_UP,
});

/**
 * Safely converts a BigInt paise value to a JS number when within safe integer bounds.
 */
export function toSafePaiseNumber(paise: bigint | number): number {
  if (typeof paise === "number") {
    if (!Number.isInteger(paise)) {
      throw new Error(`Expected integer paise, received float: ${paise}`);
    }
    return paise;
  }
  const maxSafe = BigInt(Number.MAX_SAFE_INTEGER);
  const minSafe = BigInt(Number.MIN_SAFE_INTEGER);
  if (paise > maxSafe || paise < minSafe) {
    throw new Error(`Paise value ${paise.toString()} exceeds MAX_SAFE_INTEGER`);
  }
  return Number(paise);
}

/**
 * Converts a rupee string/number input into signed BigInt integer paise using Decimal.js
 * (never IEEE-754 floating-point arithmetic).
 */
export function rupeesToPaiseBigInt(rupees: string | number): bigint {
  const cleaned = typeof rupees === "string" ? rupees.trim() : String(rupees);
  if (cleaned === "" || cleaned === "null" || cleaned === "undefined") {
    return 0n;
  }
  try {
    const dec = new Decimal(cleaned);
    if (!dec.isFinite()) return 0n;
    return BigInt(dec.mul(100).toDecimalPlaces(0, Decimal.ROUND_HALF_UP).toFixed(0));
  } catch {
    return 0n;
  }
}

/**
 * Converts a rupee string/number input into a validated safe-integer paise number using Decimal.js.
 */
export function rupeesToPaiseNumber(rupees: string | number): number {
  return toSafePaiseNumber(rupeesToPaiseBigInt(rupees));
}

/**
 * Converts integer paise to an exact rupee decimal string using Decimal.js.
 */
export function paiseToRupeesString(
  paise: bigint | number | string,
  decimals = 2
): string {
  try {
    const raw = typeof paise === "string" ? paise.trim() : paise.toString();
    if (!raw) return "0";
    const dec = new Decimal(raw).div(100);
    if (!dec.isFinite()) return "0";
    if (decimals <= 0) {
      return dec.toDecimalPlaces(0, Decimal.ROUND_HALF_UP).toFixed(0);
    }
    return dec.toDecimalPlaces(decimals, Decimal.ROUND_HALF_UP).toFixed(decimals);
  } catch {
    return "0";
  }
}

/**
 * Converts integer paise to rounded rupee number using Decimal.js.
 */
export function paiseToRupeesNumber(
  paise: bigint | number | string,
  decimals = 0
): number {
  return Number(paiseToRupeesString(paise, decimals));
}

/**
 * Recursively converts Prisma BigInt / Decimal fields into JSON-safe primitives.
 * BigInt values within Number.MAX_SAFE_INTEGER serialize to numbers; larger ones to strings.
 */
export function serializeJsonSafe<T>(value: T): T {
  if (value === null || value === undefined) return value;
  if (typeof value === "bigint") {
    const maxSafe = BigInt(Number.MAX_SAFE_INTEGER);
    const minSafe = BigInt(Number.MIN_SAFE_INTEGER);
    return (value <= maxSafe && value >= minSafe ? Number(value) : value.toString()) as unknown as T;
  }
  if (value instanceof Date) {
    return value.toISOString() as unknown as T;
  }
  if (typeof value === "object" && "toNumber" in value && typeof (value as { toNumber: unknown }).toNumber === "function") {
    return (value as { toNumber: () => number }).toNumber() as unknown as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => serializeJsonSafe(item)) as unknown as T;
  }
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = serializeJsonSafe(v);
    }
    return out as T;
  }
  return value;
}

/**
 * Applies basis points (e.g. 1200 = 12.00%, 500 = 5.00%) to integer paise using Decimal.js.
 */
export function applyBps(amountPaise: bigint | number, bps: number): bigint {
  const amount = new Decimal(amountPaise.toString());
  const result = amount.mul(bps).div(10000).toDecimalPlaces(0, Decimal.ROUND_HALF_UP);
  return BigInt(result.toFixed(0));
}

/**
 * Extracts tax-exclusive base and GST amount from a tax-inclusive gross amount (integer paise).
 * Example: gross = 199000 (₹1,990.00), bps = 1200 (12%):
 *   base = round(199000 * 10000 / 11200) = 177679 paise
 *   tax  = 199000 - 177679 = 21321 paise
 */
export function extractInclusiveTax(
  grossPaise: bigint | number,
  taxRateBps: number
): { taxableValuePaise: bigint; totalTaxPaise: bigint } {
  const gross = BigInt(grossPaise);
  if (gross <= 0n || taxRateBps <= 0) {
    return { taxableValuePaise: gross > 0n ? gross : 0n, totalTaxPaise: 0n };
  }
  const grossDec = new Decimal(gross.toString());
  const divisor = new Decimal(10000 + taxRateBps);
  const taxableDec = grossDec
    .mul(10000)
    .div(divisor)
    .toDecimalPlaces(0, Decimal.ROUND_HALF_UP);
  const taxableValuePaise = BigInt(taxableDec.toFixed(0));
  const totalTaxPaise = gross - taxableValuePaise;
  return { taxableValuePaise, totalTaxPaise };
}

/**
 * Allocates an integer paise total across line weights deterministically so the sum equals `totalPaise`.
 */
export function allocateProportionally(totalPaise: bigint, weights: bigint[]): bigint[] {
  if (weights.length === 0) return [];
  const totalWeight = weights.reduce((acc, w) => acc + (w > 0n ? w : 0n), 0n);
  if (totalWeight === 0n || totalPaise === 0n) {
    return weights.map(() => 0n);
  }

  const totalDec = new Decimal(totalPaise.toString());
  const weightSumDec = new Decimal(totalWeight.toString());

  const shares = weights.map((w) => {
    if (w <= 0n) return 0n;
    const exact = totalDec.mul(w.toString()).div(weightSumDec);
    return BigInt(exact.toDecimalPlaces(0, Decimal.ROUND_DOWN).toFixed(0));
  });

  let allocated = shares.reduce((acc, s) => acc + s, 0n);
  let remainder = totalPaise - allocated;
  let idx = 0;
  while (remainder > 0n && idx < shares.length) {
    if (weights[idx] > 0n) {
      shares[idx] += 1n;
      remainder -= 1n;
    }
    idx += 1;
  }

  allocated = shares.reduce((acc, s) => acc + s, 0n);
  if (allocated !== totalPaise) {
    throw new Error("Proportional allocation mismatch");
  }
  return shares;
}

/**
 * Converts finished garment centimetres (cm) to inches (in) rounded to 1 decimal place.
 */
export function cmToInches(cm: number | string): number {
  const dec = new Decimal(cm);
  return Number(dec.div(2.54).toDecimalPlaces(1, Decimal.ROUND_HALF_UP).toFixed(1));
}
