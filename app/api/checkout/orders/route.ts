import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api/response";
import { resolveRequestCart } from "@/lib/cart/session";
import { createOrderAtomic } from "@/services/checkout.service";
import { InsufficientStockError } from "@/services/inventory.service";
import { sendOrderConfirmationEmail } from "@/lib/email/resend";

const orderSchema = z.object({
  guestEmail: z.string().email().optional().nullable(),
  paymentMethod: z.enum(["RAZORPAY", "COD"]),
  idempotencyKey: z.string().min(8).max(120).optional(),
  deliveryAddress: z.object({
    recipientName: z.string().min(2),
    phone: z.string().min(10),
    line1: z.string().min(3),
    line2: z.string().optional(),
    city: z.string().min(2),
    stateSubdivisionCode: z.string().min(4),
    postalCode: z.string().length(6),
  }),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = orderSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("INVALID_ORDER_INPUT", "Please check your delivery details.", 400);
    }

    const { cart, userId } = await resolveRequestCart(false);
    if (!cart) {
      return apiError("CART_EMPTY", "Your shopping bag is empty.", 400);
    }

    const idempotencyKey =
      parsed.data.idempotencyKey || req.headers.get("x-idempotency-key") || undefined;

    const order = await createOrderAtomic({
      cartId: cart.id,
      userId,
      guestEmail: parsed.data.guestEmail,
      deliveryAddress: parsed.data.deliveryAddress,
      paymentMethod: parsed.data.paymentMethod,
      idempotencyKey,
    });

    if (order.paymentMethod === "COD" && order.status === "CONFIRMED") {
      void sendOrderConfirmationEmail(order.id);
    }

    return apiSuccess(
      {
        orderId: order.id,
        orderNumber: order.orderNumber,
        status: order.status,
        paymentMethod: order.paymentMethod,
        grandTotalPaise: order.grandTotalPaise,
      },
      201
    );
  } catch (error) {
    if (error instanceof InsufficientStockError) {
      return apiError("OUT_OF_STOCK", error.message, 409);
    }
    return apiError(
      "ORDER_CREATE_FAILED",
      error instanceof Error ? error.message : "Could not place order",
      400
    );
  }
}
