import { apiError, apiSuccess } from "@/lib/api/response";
import { attachCartCookieIfNeeded, resolveRequestCart } from "@/lib/cart/session";
import { buildCartSummary } from "@/services/cart.service";

export async function GET() {
  try {
    if (!process.env.DATABASE_URL) {
      return apiSuccess({
        cartId: "",
        items: [],
        itemCount: 0,
        subtotalPaise: 0,
        couponCode: null,
        discountPaise: 0,
        freeShippingThresholdPaise: 199900,
        remainingForFreeShippingPaise: 199900,
        qualifiesForFreeShipping: false,
        estimatedShippingPaise: 0,
        estimatedTotalPaise: 0,
      });
    }

    const { cart, newGuestToken } = await resolveRequestCart(true);
    if (!cart) return apiError("CART_UNAVAILABLE", "Cart unavailable", 500);
    const summary = await buildCartSummary(cart.id);
    return attachCartCookieIfNeeded(apiSuccess(summary), newGuestToken);
  } catch (error) {
    return apiError(
      "CART_LOAD_FAILED",
      error instanceof Error ? error.message : "Failed to load cart",
      500
    );
  }
}
