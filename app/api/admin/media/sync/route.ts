import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { apiError, apiSuccess } from "@/lib/api/response";
import { CATALOGUE_ROLES, requireApiAdmin } from "@/lib/auth/rbac";
import { revalidateStorefrontCatalogue } from "@/lib/catalogue/revalidate";

const syncImageSchema = z.object({
  productId: z.string().min(1),
  publicId: z.string().min(1),
  url: z.string().url(),
  secureUrl: z.string().url(),
  format: z.string().default("webp"),
  width: z.number().int().positive().default(1200),
  height: z.number().int().positive().default(1600),
  bytes: z.number().int().min(0).max(5 * 1024 * 1024).default(0),
  colour: z.string().optional().nullable(),
  altText: z.string().min(1).max(200),
  isPrimary: z.boolean().default(false),
});

export async function POST(req: NextRequest) {
  const { errorResponse } = await requireApiAdmin(CATALOGUE_ROLES);
  if (errorResponse) return errorResponse;

  const json = await req.json();
  const parsed = syncImageSchema.safeParse(json);
  if (!parsed.success) {
    return apiError("INVALID_MEDIA", "Invalid image metadata payload.", 400);
  }

  const count = await prisma.productImage.count({
    where: { productId: parsed.data.productId },
  });

  const makePrimary = parsed.data.isPrimary || count === 0;
  if (makePrimary) {
    await prisma.productImage.updateMany({
      where: { productId: parsed.data.productId },
      data: { isPrimary: false },
    });
  }

  const image = await prisma.productImage.create({
    data: {
      productId: parsed.data.productId,
      publicId: parsed.data.publicId,
      url: parsed.data.url,
      secureUrl: parsed.data.secureUrl,
      format: parsed.data.format,
      width: parsed.data.width,
      height: parsed.data.height,
      bytes: parsed.data.bytes,
      colour: parsed.data.colour || null,
      altText: parsed.data.altText,
      sortOrder: count,
      isPrimary: makePrimary,
    },
  });

  const product = await prisma.product.findUnique({
    where: { id: parsed.data.productId },
    select: { slug: true, status: true },
  });
  if (product?.status === "ACTIVE") {
    revalidateStorefrontCatalogue(product.slug);
  }

  return apiSuccess({ image }, 201);
}

export async function DELETE(req: NextRequest) {
  const { errorResponse } = await requireApiAdmin(CATALOGUE_ROLES);
  if (errorResponse) return errorResponse;

  const imageId = req.nextUrl.searchParams.get("imageId");
  if (!imageId) return apiError("MISSING_ID", "imageId required", 400);

  const deleted = await prisma.productImage.delete({ where: { id: imageId } });
  const remaining = await prisma.productImage.findMany({
    where: { productId: deleted.productId },
    orderBy: { sortOrder: "asc" },
  });
  if (deleted.isPrimary && remaining[0]) {
    await prisma.productImage.update({
      where: { id: remaining[0].id },
      data: { isPrimary: true },
    });
  }

  return apiSuccess({ deleted: true });
}
