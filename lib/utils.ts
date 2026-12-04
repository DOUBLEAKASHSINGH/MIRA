import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import Decimal from "decimal.js";

/**
 * Combines conditional class names with Tailwind CSS class resolution.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Formats monetary amounts stored in signed integer paise into formatted INR string
 * using Decimal.js arithmetic (zero IEEE-754 floating-point math).
 * e.g. 199000 -> "₹1,990"
 */
export function formatPaiseToINR(paise: number | bigint, includeDecimals = false): string {
  const dec = new Decimal(paise.toString()).div(100);
  const rounded = includeDecimals
    ? dec.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toFixed(2)
    : dec.toDecimalPlaces(0, Decimal.ROUND_HALF_UP).toFixed(0);
  const [intPart, fracPart] = rounded.split(".");
  const formattedInt = new Intl.NumberFormat("en-IN").format(BigInt(intPart));
  return includeDecimals && fracPart ? `₹${formattedInt}.${fracPart}` : `₹${formattedInt}`;
}
