import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { apiError, apiSuccess } from "@/lib/api/response";
import { CATALOGUE_ROLES, requireApiAdmin } from "@/lib/auth/rbac";
import { revalidateStorefrontCatalogue } from "@/lib/catalogue/revalidate";
import { getDefaultLocationId } from "@/services/inventory.service";
import { rupeesToPaiseBigInt } from "@/lib/money";

const quickSchema = z.object({
  productId: z.string().min(1),
  sellingPriceRupees: z.number().positive().optional(),
  stockDelta: z.number().int().optional(),
});

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireApiAdmin(CATALOGUE_ROLES);
  if (errorResponse || !user) return errorResponse!;

  const json = await req.json();
  const parsed = quickSchema.safeParse(json);
  if (!parsed.success) {
    return apiError("INVALID_QUICK_EDIT", "Provide valid price or stock delta.", 400);
  }

  const product = await prisma.product.findUnique({
    where: { id: parsed.data.productId },
    include: { variants: { where: { isActive: true } } },
  });
  if (!product) return apiError("NOT_FOUND", "Product not found.", 404);

  const locationId = await getDefaultLocationId();

  await prisma.$transaction(async (tx) => {
    if (parsed.data.sellingPriceRupees !== undefined) {
      const paise = rupeesToPaiseBigInt(parsed.data.sellingPriceRupees);
      await tx.productVariant.updateMany({
        where: { productId: product.id },
        data: { sellingPricePaise: paise },
      });
    }

    if (parsed.data.stockDelta && parsed.data.stockDelta !== 0 && product.variants[0]) {
      const targetVariant = product.variants[0];
      await tx.finishedGoodsInventory.upsert({
        where: {
          productVariantId_inventoryLocationId: {
            productVariantId: targetVariant.id,
            inventoryLocationId: locationId,
          },
        },
        update: { onHandQty: { increment: parsed.data.stockDelta } },
        create: {
          productVariantId: targetVariant.id,
          inventoryLocationId: locationId,
          onHandQty: Math.max(0, parsed.data.stockDelta),
        },
      });
      await tx.finishedGoodsMovement.create({
        data: {
          productVariantId: targetVariant.id,
          inventoryLocationId: locationId,
          deltaQty: parsed.data.stockDelta,
          movementType: "CORRECTION",
          note: `Quick inventory adjustment by ${user.email}`,
        },
      });
    }
  });

  if (product.status === "ACTIVE") {
    revalidateStorefrontCatalogue(product.slug);
  }

  return apiSuccess({ updated: true });
}
