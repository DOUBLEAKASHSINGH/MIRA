import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { apiError, apiSuccess } from "@/lib/api/response";
import { CATALOGUE_ROLES, requireApiAdmin } from "@/lib/auth/rbac";
import { getDefaultLocationId } from "@/services/inventory.service";
import { getDefaultEaseNote } from "@/lib/sizing/standards";

const variantInputSchema = z.object({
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

const createProductSchema = z.object({
  name: z.string().min(2).max(160),
  slug: z.string().min(2).max(180).optional(),
  shortDescription: z.string().max(400).optional(),
  fullDescription: z.string().max(8000).optional(),
  highlights: z.array(z.string()).default([]),
  fabricComposition: z.string().max(300).optional(),
  careInstructions: z.string().max(1000).optional(),
  fitLabel: z.enum(["REGULAR", "SLIM", "RELAXED", "OVERSIZED"]).default("REGULAR"),
  gender: z.enum(["MEN", "WOMEN", "UNISEX"]).default("UNISEX"),
  categoryId: z.string().min(1),
  collectionIds: z.array(z.string()).default([]),
  hsnCode: z.string().min(4).max(10).default("6205"),
  weightGrams: z.number().int().min(50).max(10000).default(250),
  packageLengthCm: z.number().positive().default(30),
  packageBreadthCm: z.number().positive().default(22),
  packageHeightCm: z.number().positive().default(3),
  tags: z.array(z.string()).default([]),
  seoTitle: z.string().max(160).optional(),
  seoDescription: z.string().max(320).optional(),
  isFeatured: z.boolean().default(false),
  sizeChartId: z.string().optional(),
  easeNotes: z.string().optional(),
  variants: z.array(variantInputSchema).optional(),
});

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function GET() {
  const { errorResponse } = await requireApiAdmin();
  if (errorResponse) return errorResponse;

  const products = await prisma.product.findMany({
    orderBy: { updatedAt: "desc" },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }], take: 1 },
      variants: {
        include: {
          inventories: { select: { onHandQty: true, reservedQty: true, heldQty: true } },
        },
      },
    },
  });

  return apiSuccess({ products });
}

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireApiAdmin(CATALOGUE_ROLES);
  if (errorResponse || !user) return errorResponse!;

  try {
    const json = await req.json();
    const parsed = createProductSchema.safeParse(json);
    if (!parsed.success) {
      return apiError(
        "INVALID_PRODUCT",
        "Please complete required product fields.",
        400,
        parsed.error.issues.map((i) => ({ field: i.path.join("."), issue: i.message }))
      );
    }

    const baseSlug = slugify(parsed.data.slug || parsed.data.name);
    const existingSlug = await prisma.product.findUnique({ where: { slug: baseSlug } });
    const finalSlug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;
    const locationId =
      parsed.data.variants && parsed.data.variants.length > 0
        ? await getDefaultLocationId()
        : null;

    const product = await prisma.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          name: parsed.data.name.trim(),
          slug: finalSlug,
          shortDescription: parsed.data.shortDescription || null,
          fullDescription: parsed.data.fullDescription || null,
          highlights: parsed.data.highlights,
          fabricComposition: parsed.data.fabricComposition || null,
          careInstructions: parsed.data.careInstructions || null,
          fitLabel: parsed.data.fitLabel,
          gender: parsed.data.gender,
          categoryId: parsed.data.categoryId,
          hsnCode: parsed.data.hsnCode,
          weightGrams: parsed.data.weightGrams,
          packageLengthCm: parsed.data.packageLengthCm,
          packageBreadthCm: parsed.data.packageBreadthCm,
          packageHeightCm: parsed.data.packageHeightCm,
          tags: parsed.data.tags,
          seoTitle: parsed.data.seoTitle || null,
          seoDescription: parsed.data.seoDescription || null,
          isFeatured: parsed.data.isFeatured,
          status: "DRAFT",
          collections: parsed.data.collectionIds.length
            ? {
                create: parsed.data.collectionIds.map((cid, idx) => ({
                  collectionId: cid,
                  sortOrder: idx + 1,
                })),
              }
            : undefined,
          ...(parsed.data.sizeChartId
            ? {
                sizeSpecifications: {
                  create: {
                    sizeChartId: parsed.data.sizeChartId,
                    fitLabel: parsed.data.fitLabel,
                    easeNotes: parsed.data.easeNotes || getDefaultEaseNote(parsed.data.fitLabel),
                    version: 1,
                    isActive: true,
                  },
                },
              }
            : {}),
        },
        include: {
          category: true,
          images: true,
          variants: true,
          collections: true,
          sizeSpecifications: true,
        },
      });

      if (parsed.data.variants && parsed.data.variants.length > 0 && locationId) {
        for (const v of parsed.data.variants) {
          const savedVariant = await tx.productVariant.create({
            data: {
              productId: created.id,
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

          const stock = v.initialStock ?? 0;
          await tx.finishedGoodsInventory.create({
            data: {
              productVariantId: savedVariant.id,
              inventoryLocationId: locationId,
              onHandQty: stock,
              reservedQty: 0,
              heldQty: 0,
            },
          });
          if (stock > 0) {
            await tx.finishedGoodsMovement.create({
              data: {
                productVariantId: savedVariant.id,
                inventoryLocationId: locationId,
                deltaQty: stock,
                movementType: "CORRECTION",
                note: "Initial portal variant opening stock",
              },
            });
          }
        }
      }

      await tx.adminAuditLog.create({
        data: {
          userId: user.id,
          action: "CREATE_PRODUCT_DRAFT",
          entityType: "Product",
          entityId: created.id,
          detailsJson: { name: created.name, slug: created.slug },
        },
      });

      return created;
    });

    return apiSuccess({ product }, 201);
  } catch (error) {
    return apiError(
      "PRODUCT_CREATE_FAILED",
      error instanceof Error ? error.message : "Failed to create product",
      500
    );
  }
}
