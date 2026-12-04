import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { apiError, apiSuccess } from "@/lib/api/response";
import { requireApiAdmin } from "@/lib/auth/rbac";

const statusSchema = z.object({
  status: z.enum([
    "PLANNED",
    "CUTTING",
    "STITCHING",
    "FINISHING",
    "QC_PENDING",
    "COMPLETED",
    "CANCELLED",
  ]),
  actualQty: z.number().int().min(0).optional(),
});

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireApiAdmin();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const json = await req.json();
  const parsed = statusSchema.safeParse(json);
  if (!parsed.success) {
    return apiError("INVALID_STATUS", "Invalid batch status.", 400);
  }

  const batch = await prisma.productionBatch.findUnique({ where: { id } });
  if (!batch) return apiError("NOT_FOUND", "Batch not found.", 404);

  if (parsed.data.status === "COMPLETED") {
    const qcPassed = await prisma.qualityInspection.findFirst({
      where: { productionBatchId: id, acceptedQty: { gt: 0 } },
    });
    if (!qcPassed) {
      return apiError(
        "QC_REQUIRED",
        "Production batch cannot be marked COMPLETED until QC Inspection accepts units.",
        409
      );
    }
  }

  const updated = await prisma.productionBatch.update({
    where: { id },
    data: {
      status: parsed.data.status,
      ...(parsed.data.actualQty !== undefined ? { actualQty: parsed.data.actualQty } : {}),
      ...(parsed.data.status === "CUTTING" && !batch.startedAt ? { startedAt: new Date() } : {}),
      ...(parsed.data.status === "COMPLETED" ? { completedAt: new Date() } : {}),
    },
  });

  return apiSuccess({ batch: updated });
}
