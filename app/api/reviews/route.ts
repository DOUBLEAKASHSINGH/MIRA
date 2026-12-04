import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { apiError, apiSuccess } from "@/lib/api/response";
import { requireApiUser } from "@/lib/auth/rbac";

const reviewSchema = z.object({
  productId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  title: z.string().max(120).optional(),
  body: z.string().min(5).max(1500),
  photoUrls: z.array(z.string().url()).max(3).optional(),
});

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  const json = await req.json();
  const parsed = reviewSchema.safeParse(json);
  if (!parsed.success) {
    return apiError("INVALID_REVIEW", "Please provide a valid rating and review.", 400);
  }

  // Check if customer has an order containing this product
  const verifiedOrderItem = await prisma.orderItem.findFirst({
    where: {
      order: { userId: user.id, status: { in: ["CONFIRMED", "FULFILLED", "DELIVERED"] } },
      productVariant: { productId: parsed.data.productId },
    },
    select: { id: true },
  });

  const review = await prisma.review.create({
    data: {
      productId: parsed.data.productId,
      userId: user.id,
      orderItemId: verifiedOrderItem?.id || null,
      rating: parsed.data.rating,
      title: parsed.data.title || null,
      body: parsed.data.body,
      photoUrls: parsed.data.photoUrls || [],
      isVerifiedPurchase: Boolean(verifiedOrderItem),
      status: "APPROVED",
    },
  });

  return apiSuccess(review, 201);
}
