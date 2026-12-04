import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { apiError, apiSuccess } from "@/lib/api/response";
import { CATALOGUE_ROLES, requireApiAdmin } from "@/lib/auth/rbac";
import { revalidateStorefrontCatalogue } from "@/lib/catalogue/revalidate";

const reorderSchema = z.object({
  productId: z.string().min(1),
  orderedImageIds: z.array(z.string().min(1)).min(1),
  primaryImageId: z.string().min(1),
  altUpdates: z.record(z.string()).optional(),
});

export async function POST(req: NextRequest) {
  const { errorResponse } = await requireApiAdmin(CATALOGUE_ROLES);
  if (errorResponse) return errorResponse;

  const json = await req.json();
  const parsed = reorderSchema.safeParse(json);
  if (!parsed.success) {
    return apiError("INVALID_REORDER", "Invalid image order payload.", 400);
  }

  const { productId, orderedImageIds, primaryImageId, altUpdates } = parsed.data;

  await prisma.$transaction(async (tx) => {
    for (let i = 0; i < orderedImageIds.length; i++) {
      const imgId = orderedImageIds[i];
      await tx.productImage.updateMany({
        where: { id: imgId, productId },
        data: {
          sortOrder: i,
          isPrimary: imgId === primaryImageId,
          ...(altUpdates?.[imgId] ? { altText: altUpdates[imgId] } : {}),
        },
      });
    }
  });

  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { slug: true, status: true },
  });
  if (product?.status === "ACTIVE") {
    revalidateStorefrontCatalogue(product.slug);
  }

  return apiSuccess({ reordered: true });
}
