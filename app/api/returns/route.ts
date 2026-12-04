import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { apiError, apiSuccess } from "@/lib/api/response";
import { requireApiUser } from "@/lib/auth/rbac";

const returnSchema = z.object({
  orderId: z.string().min(1),
  orderItemId: z.string().min(1),
  quantity: z.number().int().min(1).max(10).default(1),
  type: z.enum(["RETURN", "EXCHANGE"]).default("RETURN"),
  reason: z.string().min(2).max(120),
  customerNotes: z.string().max(1000).optional(),
  photoUrls: z.array(z.string().url()).max(3).optional(),
});

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await req.json();
    const parsed = returnSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("INVALID_RETURN_REQUEST", "Please fill in valid return details.", 400);
    }

    const order = await prisma.order.findFirst({
      where: { id: parsed.data.orderId, userId: user.id },
      include: { items: true },
    });

    if (!order) {
      return apiError("ORDER_NOT_FOUND", "Order not found.", 404);
    }

    const orderItem = order.items.find((i) => i.id === parsed.data.orderItemId);
    if (!orderItem || parsed.data.quantity > orderItem.quantity) {
      return apiError("INVALID_ITEM", "Invalid order item or quantity.", 400);
    }

    const created = await prisma.returnRequest.create({
      data: {
        orderId: order.id,
        userId: user.id,
        type: parsed.data.type,
        status: "REQUESTED",
        reason: parsed.data.reason,
        customerNotes: parsed.data.customerNotes || null,
        photoUrls: parsed.data.photoUrls || [],
        items: {
          create: {
            orderItemId: orderItem.id,
            quantity: parsed.data.quantity,
          },
        },
      },
      include: { items: true },
    });

    return apiSuccess({ returnRequest: created }, 201);
  } catch (error) {
    return apiError(
      "RETURN_SUBMIT_FAILED",
      error instanceof Error ? error.message : "Could not submit return request",
      500
    );
  }
}
