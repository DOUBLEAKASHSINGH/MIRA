import { MockShippingProvider } from "./mock-provider";
import { ShiprocketAdapter } from "./shiprocket-adapter";
import type { ShippingProvider } from "./types";

export * from "./types";
export { MockShippingProvider } from "./mock-provider";
export { ShiprocketAdapter } from "./shiprocket-adapter";

const mockProvider = new MockShippingProvider();
const shiprocketAdapter = new ShiprocketAdapter();

/**
 * Returns the configured ShippingProvider implementation.
 * Core order, checkout, and fulfilment modules must use this factory and never import Shiprocket directly.
 */
export function getShippingProvider(): ShippingProvider {
  const configured = (process.env.SHIPPING_PROVIDER || "mock").toLowerCase();
  if (configured === "shiprocket") {
    return shiprocketAdapter;
  }
  return mockProvider;
}
