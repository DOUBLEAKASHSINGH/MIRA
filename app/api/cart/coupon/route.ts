import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { apiError, apiSuccess } from "@/lib/api/response";
import { resolveRequestCart } from "@/lib/cart/session";
import { buildCartSummary, evaluateCouponDiscount } from "@/services/cart.service";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { code?: string };
    const code = (body.code || "").trim().toUpperCase();
    if (!code) {
      return apiError("INVALID_COUPON", "Please enter a promo code.", 400);
    }

    const { cart, userId } = await resolveRequestCart(false);
    if (!cart) return apiError("CART_NOT_FOUND", "Bag is empty.", 404);

    const summaryBefore = await buildCartSummary(cart.id);
    const check = await evaluateCouponDiscount({
      code,
      subtotalPaise: BigInt(summaryBefore.subtotalPaise),
      userId,
    });

    if (!check.valid) {
      return apiError("COUPON_REJECTED", check.reason || "Promo code invalid.", 400);
    }

    await prisma.cart.update({
      where: { id: cart.id },
      data: { couponCode: code },
    });

    const summary = await buildCartSummary(cart.id);
    return apiSuccess(summary);
  } catch (error) {
    return apiError(
      "COUPON_ERROR",
      error instanceof Error ? error.message : "Failed to apply promo code",
      500
    );
  }
}

export async function DELETE() {
  try {
    const { cart } = await resolveRequestCart(false);
    if (!cart) return apiError("CART_NOT_FOUND", "Cart not found.", 404);

    await prisma.cart.update({
      where: { id: cart.id },
      data: { couponCode: null },
    });

    const summary = await buildCartSummary(cart.id);
    return apiSuccess(summary);
  } catch (error) {
    return apiError(
      "COUPON_REMOVE_ERROR",
      error instanceof Error ? error.message : "Failed to remove promo code",
      500
    );
  }
}
