import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { apiError, apiSuccess } from "@/lib/api/response";
import { requireApiAdmin } from "@/lib/auth/rbac";

const createBatchSchema = z.object({
  batchNumber: z.string().max(40).optional(),
  productVariantId: z.string().min(1),
  plannedQty: z.number().int().min(1).max(5000),
  supervisorName: z.string().max(100).optional(),
  notes: z.string().max(500).optional(),
  materialCostPaise: z.number().int().min(0).default(0),
  labourCostPaise: z.number().int().min(0).default(0),
  overheadCostPaise: z.number().int().min(0).default(0),
  isCostEstimate: z.boolean().default(true),
});

export async function GET() {
  const { errorResponse } = await requireApiAdmin();
  if (errorResponse) return errorResponse;

  const [batches, variants] = await Promise.all([
    prisma.productionBatch.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        product: { select: { name: true, slug: true } },
        productVariant: {
          include: { size: { select: { label: true } } },
        },
        patternVersion: { select: { versionLabel: true } },
        qualityInspections: true,
        costRecords: true,
      },
    }),
    prisma.productVariant.findMany({
      where: { isActive: true },
      orderBy: { skuCode: "asc" },
      include: {
        product: { select: { id: true, name: true } },
        size: { select: { label: true } },
      },
    }),
  ]);

  return apiSuccess({ batches, variants });
}

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireApiAdmin();
  if (errorResponse || !user) return errorResponse!;

  try {
    const json = await req.json();
    const parsed = createBatchSchema.safeParse(json);
    if (!parsed.success) {
      return apiError("INVALID_BATCH", "Check production batch parameters.", 400);
    }

    const variant = await prisma.productVariant.findUnique({
      where: { id: parsed.data.productVariantId },
      include: {
        product: {
          include: {
            patternVersions: { orderBy: { createdAt: "desc" }, take: 1 },
            sizeSpecifications: { where: { isActive: true }, orderBy: { version: "desc" }, take: 1 },
          },
        },
      },
    });

    if (!variant) return apiError("VARIANT_NOT_FOUND", "SKU variant not found.", 404);

    let patternId = variant.product.patternVersions[0]?.id;
    if (!patternId) {
      const pv = await prisma.patternVersion.create({
        data: {
          productId: variant.productId,
          versionLabel: "v1.0",
          status: "APPROVED",
          notes: "Auto-created initial pattern version",
        },
      });
      patternId = pv.id;
    }

    let sizeSpecId = variant.product.sizeSpecifications[0]?.id;
    if (!sizeSpecId) {
      const fallbackChart = await prisma.sizeChart.findFirst({ where: { status: "APPROVED" } });
      if (!fallbackChart) {
        return apiError("MISSING_SIZE_SPEC", "No approved size specification linked to this product.", 400);
      }
      const spec = await prisma.productSizeSpecification.create({
        data: {
          productId: variant.productId,
          sizeChartId: fallbackChart.id,
          fitLabel: variant.product.fitLabel,
          version: 1,
          isActive: true,
        },
      });
      sizeSpecId = spec.id;
    }

    const batchNumber =
      parsed.data.batchNumber?.trim().toUpperCase() ||
      `MB-${new Date().getFullYear().toString().slice(-2)}-${String(
        Math.floor(1000 + Math.random() * 9000)
      )}`;

    const batch = await prisma.$transaction(async (tx) => {
      const created = await tx.productionBatch.create({
        data: {
          batchNumber,
          productId: variant.productId,
          productVariantId: variant.id,
          patternVersionId: patternId!,
          productSizeSpecificationId: sizeSpecId!,
          plannedQty: parsed.data.plannedQty,
          supervisorName: parsed.data.supervisorName || "MIRA Atelier Lead",
          notes: parsed.data.notes || null,
          status: "PLANNED",
        },
      });

      const costs: Array<{ costType: "MATERIAL" | "DIRECT_LABOUR" | "OVERHEAD"; amountPaise: bigint }> = [];
      if (parsed.data.materialCostPaise > 0) {
        costs.push({ costType: "MATERIAL", amountPaise: BigInt(parsed.data.materialCostPaise) });
      }
      if (parsed.data.labourCostPaise > 0) {
        costs.push({ costType: "DIRECT_LABOUR", amountPaise: BigInt(parsed.data.labourCostPaise) });
      }
      if (parsed.data.overheadCostPaise > 0) {
        costs.push({ costType: "OVERHEAD", amountPaise: BigInt(parsed.data.overheadCostPaise) });
      }

      if (costs.length > 0) {
        await tx.productionCostRecord.createMany({
          data: costs.map((c) => ({
            productionBatchId: created.id,
            costType: c.costType,
            amountPaise: c.amountPaise,
            isEstimate: parsed.data.isCostEstimate,
          })),
        });
      }

      return created;
    });

    return apiSuccess({ batch }, 201);
  } catch (error) {
    return apiError(
      "BATCH_CREATE_FAILED",
      error instanceof Error ? error.message : "Could not create production batch",
      500
    );
  }
}
