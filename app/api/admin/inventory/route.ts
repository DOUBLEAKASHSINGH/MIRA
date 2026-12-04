import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { apiError, apiSuccess } from "@/lib/api/response";
import { requireApiAdmin } from "@/lib/auth/rbac";
import { getDefaultLocationId } from "@/services/inventory.service";

const adjustSchema = z.object({
  productVariantId: z.string().min(1),
  deltaQty: z.number().int().refine((n) => n !== 0),
  movementType: z.enum(["CORRECTION", "DAMAGE", "QUALITY_HOLD"]),
  note: z.string().min(3).max(300),
});

export async function GET() {
  const { errorResponse } = await requireApiAdmin();
  if (errorResponse) return errorResponse;

  const [inventories, movements] = await Promise.all([
    prisma.finishedGoodsInventory.findMany({
      orderBy: { updatedAt: "desc" },
      include: {
        productVariant: {
          include: {
            product: { select: { name: true, slug: true } },
            size: { select: { label: true } },
          },
        },
      },
    }),
    prisma.finishedGoodsMovement.findMany({
      orderBy: { createdAt: "desc" },
      take: 40,
      include: {
        productVariant: { select: { skuCode: true } },
      },
    }),
  ]);

  return apiSuccess({ inventories, movements });
}

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireApiAdmin();
  if (errorResponse || !user) return errorResponse!;

  const json = await req.json();
  const parsed = adjustSchema.safeParse(json);
  if (!parsed.success) {
    return apiError("INVALID_ADJUSTMENT", "Provide SKU, non-zero delta, and reason note.", 400);
  }

  const locationId = await getDefaultLocationId();
  const { productVariantId, deltaQty, movementType, note } = parsed.data;

  const updated = await prisma.$transaction(async (tx) => {
    const inv = await tx.finishedGoodsInventory.upsert({
      where: {
        productVariantId_inventoryLocationId: {
          productVariantId,
          inventoryLocationId: locationId,
        },
      },
      update: {
        ...(movementType === "QUALITY_HOLD"
          ? { heldQty: { increment: Math.abs(deltaQty) } }
          : { onHandQty: { increment: deltaQty } }),
      },
      create: {
        productVariantId,
        inventoryLocationId: locationId,
        onHandQty: movementType === "QUALITY_HOLD" ? 0 : Math.max(0, deltaQty),
        heldQty: movementType === "QUALITY_HOLD" ? Math.abs(deltaQty) : 0,
      },
    });

    await tx.finishedGoodsMovement.create({
      data: {
        productVariantId,
        inventoryLocationId: locationId,
        deltaQty,
        movementType,
        note: `${note} (by ${user.email})`,
      },
    });

    return inv;
  });

  return apiSuccess({ inventory: updated }, 201);
}
