import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { apiError, apiSuccess } from "@/lib/api/response";
import { attachCartCookieIfNeeded, resolveRequestCart } from "@/lib/cart/session";
import { buildCartSummary } from "@/services/cart.service";
import { getVariantAvailableStock } from "@/services/inventory.service";

const addItemSchema = z.object({
  variantId: z.string().min(1),
  quantity: z.number().int().min(1).max(10).default(1),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = addItemSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("INVALID_INPUT", "Invalid cart item payload.", 400);
    }

    const { variantId, quantity } = parsed.data;
    const variant = await prisma.productVariant.findUnique({
      where: { id: variantId },
      include: { product: { select: { status: true } } },
    });

    if (!variant || !variant.isActive || variant.product.status !== "ACTIVE") {
      return apiError("VARIANT_UNAVAILABLE", "Selected variant is unavailable.", 404);
    }

    const available = await getVariantAvailableStock(variantId);
    const { cart, newGuestToken } = await resolveRequestCart(true);
    if (!cart) return apiError("CART_UNAVAILABLE", "Unable to initialize cart.", 500);

    const existing = await prisma.cartItem.findUnique({
      where: {
        cartId_productVariantId: { cartId: cart.id, productVariantId: variantId },
      },
    });

    const targetQty = (existing?.quantity || 0) + quantity;
    if (targetQty > available) {
      return apiError(
        "OUT_OF_STOCK",
        `Only ${available} unit(s) currently available in this size.`,
        409,
        [{ field: "quantity", issue: `Available stock is ${available}, requested ${targetQty}` }]
      );
    }

    await prisma.cartItem.upsert({
      where: {
        cartId_productVariantId: { cartId: cart.id, productVariantId: variantId },
      },
      update: { quantity: targetQty },
      create: { cartId: cart.id, productVariantId: variantId, quantity },
    });

    const summary = await buildCartSummary(cart.id);
    return attachCartCookieIfNeeded(apiSuccess(summary, 201), newGuestToken);
  } catch (error) {
    return apiError(
      "CART_ADD_FAILED",
      error instanceof Error ? error.message : "Failed to add item to bag",
      500
    );
  }
}
