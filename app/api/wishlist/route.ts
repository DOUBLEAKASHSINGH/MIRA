import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { apiError, apiSuccess } from "@/lib/api/response";
import { requireApiUser } from "@/lib/auth/rbac";

export async function GET() {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  const items = await prisma.wishlistItem.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: {
      productVariant: {
        include: {
          size: true,
          inventories: true,
          product: {
            select: {
              id: true,
              name: true,
              slug: true,
              fitLabel: true,
              images: {
                orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
                take: 1,
                select: { secureUrl: true, url: true, altText: true },
              },
            },
          },
        },
      },
    },
  });

  return apiSuccess({ items });
}

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  const body = (await req.json()) as { variantId?: string };
  if (!body.variantId) {
    return apiError("INVALID_INPUT", "variantId is required.", 400);
  }

  const item = await prisma.wishlistItem.upsert({
    where: {
      userId_productVariantId: {
        userId: user.id,
        productVariantId: body.variantId,
      },
    },
    update: {},
    create: {
      userId: user.id,
      productVariantId: body.variantId,
    },
  });

  return apiSuccess(item, 201);
}

export async function DELETE(req: NextRequest) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  const variantId = req.nextUrl.searchParams.get("variantId");
  if (!variantId) {
    return apiError("INVALID_INPUT", "variantId query param required.", 400);
  }

  await prisma.wishlistItem.deleteMany({
    where: { userId: user.id, productVariantId: variantId },
  });

  return apiSuccess({ removed: true });
}
