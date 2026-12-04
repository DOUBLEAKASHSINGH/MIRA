import { NextRequest } from "next/server";
import { PaymentMethod } from "@prisma/client";
import { apiError, apiSuccess } from "@/lib/api/response";
import { resolveRequestCart } from "@/lib/cart/session";
import { calculateCheckoutQuote } from "@/services/checkout.service";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      deliveryPostalCode?: string;
      stateSubdivisionCode?: string;
      paymentMethod?: PaymentMethod;
    };

    const { cart, userId } = await resolveRequestCart(false);
    if (!cart) {
      return apiError("CART_EMPTY", "Your shopping bag is empty.", 400);
    }

    const quote = await calculateCheckoutQuote({
      cartId: cart.id,
      deliveryPostalCode: body.deliveryPostalCode || "",
      stateSubdivisionCode: body.stateSubdivisionCode || "",
      paymentMethod: body.paymentMethod || "RAZORPAY",
      userId,
    });

    return apiSuccess({
      subtotalPaise: quote.subtotalPaise,
      discountPaise: quote.discountPaise,
      shippingChargePaise: quote.shippingChargePaise,
      grandTotalPaise: quote.grandTotalPaise,
      codEligible: quote.codEligible,
      codMaxOrderPaise: quote.codMaxOrderPaise,
      serviceability: quote.serviceability,
      taxBreakdown: quote.taxBreakdown,
    });
  } catch (error) {
    return apiError(
      "QUOTE_FAILED",
      error instanceof Error ? error.message : "Could not calculate checkout quote",
      400
    );
  }
}
