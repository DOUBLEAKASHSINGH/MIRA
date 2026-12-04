/**
 * MIRA Shared Type Definitions
 * Phase 1 / Stage 1 Foundations
 */

export type Gender = "MEN" | "WOMEN" | "UNISEX";

export type Role = "ADMIN" | "CATALOGUE_MANAGER" | "FULFILMENT_STAFF" | "CUSTOMER";

export type Currency = "INR";

/**
 * Monetary value stored in integer paise (1 INR = 100 paise)
 */
export type Paise = bigint | number;

/**
 * Tiered pricing spectrum categories for MIRA
 */
export type PriceTier =
  | "ACCESSIBLE_ESSENTIALS" // ₹790 - ₹1,890
  | "CORE_CONTEMPORARY"    // ₹1,990 - ₹3,490
  | "ELEVATED_CAPSULE";     // ₹3,490 - ₹5,490

export interface HealthCheckResponse {
  status: "healthy" | "unhealthy" | "degraded";
  timestamp: string;
  uptime: number;
  environment: string;
  version: string;
  checks: {
    system: "ok";
    database: "connected" | "disconnected" | "unconfigured";
    memoryUsageMB: number;
  };
}
