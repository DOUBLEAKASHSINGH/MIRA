import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { apiError, apiSuccess } from "@/lib/api/response";
import { resolveRequestCart } from "@/lib/cart/session";
import { buildCartSummary } from "@/services/cart.service";
import { getVariantAvailableStock } from "@/services/inventory.service";

const updateSchema = z.object({
  quantity: z.number().int().min(0).max(10),
});

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("INVALID_INPUT", "Invalid quantity.", 400);
    }

    const { cart } = await resolveRequestCart(false);
    if (!cart) return apiError("CART_NOT_FOUND", "Cart not found.", 404);

    const item = await prisma.cartItem.findFirst({
      where: { id, cartId: cart.id },
    });
    if (!item) return apiError("ITEM_NOT_FOUND", "Cart item not found.", 404);

    if (parsed.data.quantity === 0) {
      await prisma.cartItem.delete({ where: { id: item.id } });
    } else {
      const available = await getVariantAvailableStock(item.productVariantId);
      if (parsed.data.quantity > available) {
        return apiError(
          "OUT_OF_STOCK",
          `Only ${available} unit(s) available.`,
          409
        );
      }
      await prisma.cartItem.update({
        where: { id: item.id },
        data: { quantity: parsed.data.quantity },
      });
    }

    const summary = await buildCartSummary(cart.id);
    return apiSuccess(summary);
  } catch (error) {
    return apiError(
      "CART_UPDATE_FAILED",
      error instanceof Error ? error.message : "Failed to update bag item",
      500
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { cart } = await resolveRequestCart(false);
    if (!cart) return apiError("CART_NOT_FOUND", "Cart not found.", 404);

    await prisma.cartItem.deleteMany({
      where: { id, cartId: cart.id },
    });

    const summary = await buildCartSummary(cart.id);
    return apiSuccess(summary);
  } catch (error) {
    return apiError(
      "CART_DELETE_FAILED",
      error instanceof Error ? error.message : "Failed to remove item",
      500
    );
  }
}
