import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { apiError, apiSuccess } from "@/lib/api/response";
import { CATALOGUE_ROLES, requireApiAdmin } from "@/lib/auth/rbac";
import { GARMENT_MEASUREMENT_DEFINITIONS } from "@/lib/sizing/standards";

const createChartSchema = z.object({
  name: z.string().min(2).max(120),
  garmentGroup: z.string().min(2).max(40),
  notes: z.string().max(400).optional(),
  measurements: z.array(
    z.object({
      sizeLabel: z.string().min(1),
      entries: z.array(
        z.object({
          measurementKey: z.string().min(1),
          finishedValueCm: z.number().positive(),
        })
      ),
    })
  ),
});

export async function GET() {
  const { errorResponse } = await requireApiAdmin();
  if (errorResponse) return errorResponse;

  const [charts, sizes, measurementPoints, standards] = await Promise.all([
    prisma.sizeChart.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        entries: {
          include: {
            size: true,
            garmentMeasurement: true,
          },
        },
      },
    }),
    prisma.size.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.garmentMeasurement.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.sizeStandard.findMany(),
  ]);

  return apiSuccess({ charts, sizes, measurementPoints, standards });
}

export async function POST(req: NextRequest) {
  const { errorResponse } = await requireApiAdmin(CATALOGUE_ROLES);
  if (errorResponse) return errorResponse;

  try {
    const json = await req.json();
    const parsed = createChartSchema.safeParse(json);
    if (!parsed.success) {
      return apiError("INVALID_SIZE_CHART", "Invalid size chart dimensions.", 400);
    }

    const standard = await prisma.sizeStandard.findFirst({
      where: { status: "APPROVED" },
    });
    if (!standard) {
      return apiError("MISSING_STANDARD", "No approved SizeStandard found.", 400);
    }

    const sizes = await prisma.size.findMany({
      where: { garmentGroup: parsed.data.garmentGroup },
    });
    const sizeByLabel = new Map(sizes.map((s) => [s.label, s.id]));

    const groupDefs = GARMENT_MEASUREMENT_DEFINITIONS.filter(
      (m) => m.garmentGroup === parsed.data.garmentGroup
    );

    const chart = await prisma.$transaction(async (tx) => {
      for (const m of groupDefs) {
        await tx.garmentMeasurement.upsert({
          where: { key: m.key },
          update: {
            displayLabel: m.displayLabel,
            measurementMethod: m.measurementMethod,
            sortOrder: m.sortOrder,
          },
          create: {
            key: m.key,
            displayLabel: m.displayLabel,
            garmentGroup: m.garmentGroup,
            measurementMethod: m.measurementMethod,
            sortOrder: m.sortOrder,
          },
        });
      }

      const points = await tx.garmentMeasurement.findMany();
      const pointByKey = new Map(points.map((p) => [p.key, p.id]));

      const created = await tx.sizeChart.create({
        data: {
          name: parsed.data.name,
          sizeStandardId: standard.id,
          garmentGroup: parsed.data.garmentGroup,
          notes: parsed.data.notes || null,
          status: "APPROVED",
          version: 1,
        },
      });

      for (const row of parsed.data.measurements) {
        const sizeId = sizeByLabel.get(row.sizeLabel);
        if (!sizeId) continue;
        for (const entry of row.entries) {
          const mId = pointByKey.get(entry.measurementKey);
          if (!mId) continue;
          await tx.sizeChartEntry.create({
            data: {
              sizeChartId: created.id,
              sizeId,
              garmentMeasurementId: mId,
              finishedValueCm: entry.finishedValueCm,
            },
          });
        }
      }

      return created;
    });

    return apiSuccess({ chart }, 201);
  } catch (error) {
    return apiError(
      "SIZE_CHART_CREATE_FAILED",
      error instanceof Error ? error.message : "Could not save size chart",
      500
    );
  }
}
