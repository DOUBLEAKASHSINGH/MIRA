import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Combines conditional class names with Tailwind CSS class resolution.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Formats monetary amounts stored in integer paise into formatted INR string.
 * e.g. 199000 -> "₹1,990"
 */
export function formatPaiseToINR(paise: number | bigint, includeDecimals = false): string {
  const numericPaise = typeof paise === "bigint" ? Number(paise) : paise;
  const rupees = numericPaise / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: includeDecimals ? 2 : 0,
    maximumFractionDigits: includeDecimals ? 2 : 0,
  }).format(rupees);
}
