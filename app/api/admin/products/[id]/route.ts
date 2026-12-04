import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { apiError, apiSuccess } from "@/lib/api/response";
import { CATALOGUE_ROLES, requireApiAdmin } from "@/lib/auth/rbac";
import { revalidateStorefrontCatalogue } from "@/lib/catalogue/revalidate";
import { getDefaultLocationId } from "@/services/inventory.service";
import { getDefaultEaseNote } from "@/lib/sizing/standards";

const variantInputSchema = z.object({
  id: z.string().optional(),
  skuCode: z.string().min(2),
  barcode: z.string().optional().nullable(),
  colour: z.string().min(1),
  colourHex: z.string().min(4),
  sizeId: z.string().min(1),
  sellingPricePaise: z.number().int().min(100),
  compareAtPricePaise: z.number().int().min(100).nullable().optional(),
  isActive: z.boolean().default(true),
  initialStock: z.number().int().min(0).optional(),
});

const updateProductSchema = z.object({
  name: z.string().min(2).max(160).optional(),
  slug: z.string().min(2).max(180).optional(),
  shortDescription: z.string().max(400).nullable().optional(),
  fullDescription: z.string().max(8000).nullable().optional(),
  highlights: z.array(z.string()).optional(),
  fabricComposition: z.string().max(300).nullable().optional(),
  careInstructions: z.string().max(1000).nullable().optional(),
  fitLabel: z.enum(["REGULAR", "SLIM", "RELAXED", "OVERSIZED"]).optional(),
  gender: z.enum(["MEN", "WOMEN", "UNISEX"]).optional(),
  categoryId: z.string().optional(),
  collectionIds: z.array(z.string()).optional(),
  hsnCode: z.string().min(4).max(10).optional(),
  weightGrams: z.number().int().min(50).max(10000).optional(),
  packageLengthCm: z.number().positive().optional(),
  packageBreadthCm: z.number().positive().optional(),
  packageHeightCm: z.number().positive().optional(),
  tags: z.array(z.string()).optional(),
  seoTitle: z.string().max(160).nullable().optional(),
  seoDescription: z.string().max(320).nullable().optional(),
  isFeatured: z.boolean().optional(),
  sizeChartId: z.string().nullable().optional(),
  easeNotes: z.string().nullable().optional(),
  variants: z.array(variantInputSchema).optional(),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireApiAdmin();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      category: true,
      collections: true,
      images: { orderBy: { sortOrder: "asc" } },
      variants: {
        include: {
          size: true,
          inventories: true,
        },
        orderBy: { createdAt: "asc" },
      },
      sizeSpecifications: {
        where: { isActive: true },
        orderBy: { version: "desc" },
        take: 1,
      },
    },
  });

  if (!product) return apiError("NOT_FOUND", "Product not found.", 404);
  return apiSuccess({ product });
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApiAdmin(CATALOGUE_ROLES);
  if (errorResponse || !user) return errorResponse!;

  try {
    const { id } = await context.params;
    const json = await req.json();
    const parsed = updateProductSchema.safeParse(json);
    if (!parsed.success) {
      return apiError("INVALID_INPUT", "Invalid product update payload.", 400);
    }

    const d = parsed.data;
    const locationId = await getDefaultLocationId();

    const updated = await prisma.$transaction(async (tx) => {
      const prod = await tx.product.update({
        where: { id },
        data: {
          ...(d.name !== undefined ? { name: d.name.trim() } : {}),
          ...(d.slug !== undefined ? { slug: d.slug.trim() } : {}),
          ...(d.shortDescription !== undefined ? { shortDescription: d.shortDescription } : {}),
          ...(d.fullDescription !== undefined ? { fullDescription: d.fullDescription } : {}),
          ...(d.highlights !== undefined ? { highlights: d.highlights } : {}),
          ...(d.fabricComposition !== undefined ? { fabricComposition: d.fabricComposition } : {}),
          ...(d.careInstructions !== undefined ? { careInstructions: d.careInstructions } : {}),
          ...(d.fitLabel !== undefined ? { fitLabel: d.fitLabel } : {}),
          ...(d.gender !== undefined ? { gender: d.gender } : {}),
          ...(d.categoryId !== undefined ? { categoryId: d.categoryId } : {}),
          ...(d.hsnCode !== undefined ? { hsnCode: d.hsnCode } : {}),
          ...(d.weightGrams !== undefined ? { weightGrams: d.weightGrams } : {}),
          ...(d.packageLengthCm !== undefined ? { packageLengthCm: d.packageLengthCm } : {}),
          ...(d.packageBreadthCm !== undefined ? { packageBreadthCm: d.packageBreadthCm } : {}),
          ...(d.packageHeightCm !== undefined ? { packageHeightCm: d.packageHeightCm } : {}),
          ...(d.tags !== undefined ? { tags: d.tags } : {}),
          ...(d.seoTitle !== undefined ? { seoTitle: d.seoTitle } : {}),
          ...(d.seoDescription !== undefined ? { seoDescription: d.seoDescription } : {}),
          ...(d.isFeatured !== undefined ? { isFeatured: d.isFeatured } : {}),
        },
      });

      if (d.collectionIds !== undefined) {
        await tx.productCollection.deleteMany({ where: { productId: id } });
        if (d.collectionIds.length > 0) {
          await tx.productCollection.createMany({
            data: d.collectionIds.map((cid, idx) => ({
              productId: id,
              collectionId: cid,
              sortOrder: idx + 1,
            })),
          });
        }
      }

      if (d.sizeChartId) {
        const nextFit = d.fitLabel || prod.fitLabel;
        await tx.productSizeSpecification.updateMany({
          where: { productId: id, isActive: true },
          data: { isActive: false },
        });
        const maxSpec = await tx.productSizeSpecification.findFirst({
          where: { productId: id },
          orderBy: { version: "desc" },
        });
        await tx.productSizeSpecification.create({
          data: {
            productId: id,
            sizeChartId: d.sizeChartId,
            fitLabel: nextFit,
            easeNotes: d.easeNotes || getDefaultEaseNote(nextFit),
            version: (maxSpec?.version || 0) + 1,
            isActive: true,
          },
        });
      } else if (d.fitLabel !== undefined || d.easeNotes !== undefined) {
        await tx.productSizeSpecification.updateMany({
          where: { productId: id, isActive: true },
          data: {
            ...(d.fitLabel !== undefined ? { fitLabel: d.fitLabel } : {}),
            ...(d.easeNotes !== undefined
              ? { easeNotes: d.easeNotes || getDefaultEaseNote(d.fitLabel || prod.fitLabel) }
              : {}),
          },
        });
      }

      if (d.variants) {
        for (const v of d.variants) {
          const savedVariant = await tx.productVariant.upsert({
            where: {
              productId_colour_sizeId: {
                productId: id,
                colour: v.colour,
                sizeId: v.sizeId,
              },
            },
            update: {
              skuCode: v.skuCode,
              barcode: v.barcode || null,
              colourHex: v.colourHex,
              sellingPricePaise: BigInt(v.sellingPricePaise),
              compareAtPricePaise: v.compareAtPricePaise
                ? BigInt(v.compareAtPricePaise)
                : null,
              isActive: v.isActive,
            },
            create: {
              productId: id,
              skuCode: v.skuCode,
              barcode: v.barcode || null,
              colour: v.colour,
              colourHex: v.colourHex,
              sizeId: v.sizeId,
              sellingPricePaise: BigInt(v.sellingPricePaise),
              compareAtPricePaise: v.compareAtPricePaise
                ? BigInt(v.compareAtPricePaise)
                : null,
              isActive: v.isActive,
            },
          });

          if (v.initialStock !== undefined) {
            const existingInv = await tx.finishedGoodsInventory.findUnique({
              where: {
                productVariantId_inventoryLocationId: {
                  productVariantId: savedVariant.id,
                  inventoryLocationId: locationId,
                },
              },
            });
            if (!existingInv) {
              await tx.finishedGoodsInventory.create({
                data: {
                  productVariantId: savedVariant.id,
                  inventoryLocationId: locationId,
                  onHandQty: v.initialStock,
                  reservedQty: 0,
                  heldQty: 0,
                },
              });
              if (v.initialStock > 0) {
                await tx.finishedGoodsMovement.create({
                  data: {
                    productVariantId: savedVariant.id,
                    inventoryLocationId: locationId,
                    deltaQty: v.initialStock,
                    movementType: "CORRECTION",
                    note: "Portal variant opening stock",
                  },
                });
              }
            }
          }
        }
      }

      return prod;
    });

    if (updated.status === "ACTIVE") {
      revalidateStorefrontCatalogue(updated.slug);
    }

    return apiSuccess({ product: updated });
  } catch (error) {
    return apiError(
      "PRODUCT_UPDATE_FAILED",
      error instanceof Error ? error.message : "Failed to update product",
      500
    );
  }
}
