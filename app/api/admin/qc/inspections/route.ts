import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { apiError, apiSuccess } from "@/lib/api/response";
import { requireApiAdmin } from "@/lib/auth/rbac";
import { postQcAcceptedStock } from "@/services/inventory.service";

const qcSchema = z.object({
  productionBatchId: z.string().min(1),
  inspectedQty: z.number().int().min(1),
  acceptedQty: z.number().int().min(0),
  rejectedQty: z.number().int().min(0),
  heldQty: z.number().int().min(0).default(0),
  notes: z.string().max(500).optional(),
  measurementChecks: z
    .array(
      z.object({
        measurementKey: z.string().min(1),
        expectedCm: z.number().positive(),
        actualCm: z.number().positive(),
        toleranceCm: z.number().positive().default(0.75),
      })
    )
    .default([]),
});

export async function GET() {
  const { errorResponse } = await requireApiAdmin();
  if (errorResponse) return errorResponse;

  const [inspections, pendingBatchesRaw, measurements] = await Promise.all([
    prisma.qualityInspection.findMany({
      orderBy: { inspectedAt: "desc" },
      take: 30,
      include: {
        productionBatch: {
          include: {
            product: { select: { name: true } },
            productVariant: { select: { skuCode: true, colour: true } },
          },
        },
        measurementInspections: {
          include: { garmentMeasurement: { select: { displayLabel: true } } },
        },
      },
    }),
    prisma.productionBatch.findMany({
      where: { status: { in: ["FINISHING", "QC_PENDING"] } },
      include: {
        product: { select: { name: true } },
        productVariant: { include: { size: true } },
        productSizeSpecification: {
          include: {
            tolerances: { include: { garmentMeasurement: true } },
            sizeChart: {
              include: {
                entries: {
                  include: { garmentMeasurement: true, size: true },
                },
              },
            },
          },
        },
      },
    }),
    prisma.garmentMeasurement.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);

  const pendingBatches = pendingBatchesRaw.map((b) => {
    const sizeId = b.productVariant.sizeId;
    const tolByKey = new Map(
      b.productSizeSpecification.tolerances.map((t) => [
        t.garmentMeasurement.key,
        Number(t.upperToleranceCm),
      ])
    );

    const specPoints = b.productSizeSpecification.sizeChart.entries
      .filter((e) => e.sizeId === sizeId)
      .sort((a, c) => a.garmentMeasurement.sortOrder - c.garmentMeasurement.sortOrder)
      .map((e) => ({
        measurementKey: e.garmentMeasurement.key,
        displayLabel: e.garmentMeasurement.displayLabel,
        expectedCm: Number(e.finishedValueCm),
        toleranceCm: tolByKey.get(e.garmentMeasurement.key) ?? 0.75,
      }));

    return {
      id: b.id,
      batchNumber: b.batchNumber,
      plannedQty: b.plannedQty,
      product: b.product,
      productVariant: b.productVariant,
      specPoints,
    };
  });

  return apiSuccess({ inspections, pendingBatches, measurements });
}

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireApiAdmin();
  if (errorResponse || !user) return errorResponse!;

  try {
    const json = await req.json();
    const parsed = qcSchema.safeParse(json);
    if (!parsed.success) {
      return apiError("INVALID_QC", "Check inspected/accepted/rejected quantities.", 400);
    }

    const d = parsed.data;
    if (d.acceptedQty + d.rejectedQty + d.heldQty !== d.inspectedQty) {
      return apiError(
        "QTY_MISMATCH",
        "Accepted + Rejected + Held must equal Inspected quantity.",
        400
      );
    }

    const batch = await prisma.productionBatch.findUnique({
      where: { id: d.productionBatchId },
    });
    if (!batch) return apiError("BATCH_NOT_FOUND", "Production batch not found.", 404);

    const measurementMap = new Map(
      (await prisma.garmentMeasurement.findMany()).map((m) => [m.key, m.id])
    );

    const anyMeasurementFailed = d.measurementChecks.some(
      (mc) => Math.abs(mc.actualCm - mc.expectedCm) > mc.toleranceCm
    );

    const outcome =
      d.acceptedQty === 0 || anyMeasurementFailed
        ? "FAIL"
        : d.heldQty > 0
        ? "REWORK"
        : "PASS";

    const inspection = await prisma.$transaction(async (tx) => {
      const created = await tx.qualityInspection.create({
        data: {
          productionBatchId: batch.id,
          stage: "FINAL",
          inspectedQty: d.inspectedQty,
          acceptedQty: d.acceptedQty,
          rejectedQty: d.rejectedQty,
          heldQty: d.heldQty,
          inspectorId: user.id,
          outcome,
          notes: d.notes || null,
          measurementInspections: {
            create: d.measurementChecks
              .filter((mc) => measurementMap.has(mc.measurementKey))
              .map((mc) => ({
                productVariantId: batch.productVariantId,
                garmentMeasurementId: measurementMap.get(mc.measurementKey)!,
                expectedCm: mc.expectedCm,
                actualCm: mc.actualCm,
                toleranceCm: mc.toleranceCm,
                result:
                  Math.abs(mc.actualCm - mc.expectedCm) <= mc.toleranceCm
                    ? "PASS"
                    : "FAIL",
              })),
          },
        },
        include: { measurementInspections: true },
      });

      // NON-NEGOTIABLE QC GATE: Only acceptedQty enters sellable FinishedGoodsInventory
      if (d.acceptedQty > 0) {
        await postQcAcceptedStock(tx, {
          productionBatchId: batch.id,
          productVariantId: batch.productVariantId,
          acceptedQty: d.acceptedQty,
        });
      }

      await tx.productionBatch.update({
        where: { id: batch.id },
        data: {
          actualQty: { increment: d.acceptedQty },
          status: d.acceptedQty > 0 ? "COMPLETED" : "QC_PENDING",
          completedAt: d.acceptedQty > 0 ? new Date() : null,
        },
      });

      return created;
    });

    return apiSuccess({ inspection }, 201);
  } catch (error) {
    return apiError(
      "QC_FAILED",
      error instanceof Error ? error.message : "Could not record QC inspection",
      500
    );
  }
}
