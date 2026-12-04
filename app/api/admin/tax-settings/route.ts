import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { apiError, apiSuccess } from "@/lib/api/response";
import { requireApiAdmin } from "@/lib/auth/rbac";
import { resolveIndianState } from "@/lib/utils/state";

const registeredAddressSchema = z
  .object({
    line1: z.string().trim().optional().default(""),
    city: z.string().trim().optional().default(""),
    postalCode: z.string().trim().optional().default(""),
  })
  .optional();

const taxSettingsSchema = z.object({
  legalName: z.string().min(2),
  tradeName: z.string().min(2),
  gstin: z.string().length(15),
  stateSubdivisionCode: z.string().min(4),
  pricesIncludeTax: z.boolean(),
  invoicePrefix: z.string().min(2).max(16),
  creditNotePrefix: z.string().min(2).max(16),
  registeredAddress: registeredAddressSchema,
});

const taxRateSchema = z.object({
  hsnCode: z.string().trim().min(4).max(8),
  thresholdPaise: z.number().int().nonnegative(),
  rateBpsBelow: z.number().int().min(0).max(5000),
  rateBpsAbove: z.number().int().min(0).max(5000),
  categoryName: z.string().trim().min(2).optional().default("Indian Apparel & Garments"),
});

export async function GET() {
  const { errorResponse } = await requireApiAdmin(["ADMIN"]);
  if (errorResponse) return errorResponse;

  const [settings, taxRates, taxCategories] = await Promise.all([
    prisma.taxSettings.findFirst({ where: { isActive: true } }),
    prisma.taxRate.findMany({
      orderBy: { hsnCode: "asc" },
      include: { taxCategory: { select: { name: true } } },
    }),
    prisma.taxCategory.findMany({ orderBy: { name: "asc" } }),
  ]);

  return apiSuccess({ settings, taxRates, taxCategories });
}

export async function PUT(req: NextRequest) {
  const { errorResponse } = await requireApiAdmin(["ADMIN"]);
  if (errorResponse) return errorResponse;

  const body = await req.json();
  const parsed = taxSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("INVALID_TAX_SETTINGS", "Check GSTIN (15 chars) and required fields.", 400);
  }

  const state = resolveIndianState({
    stateSubdivisionCode: parsed.data.stateSubdivisionCode,
  });

  const existing = await prisma.taxSettings.findFirst({ where: { isActive: true } });
  const updated = existing
    ? await prisma.taxSettings.update({
        where: { id: existing.id },
        data: {
          legalName: parsed.data.legalName,
          tradeName: parsed.data.tradeName,
          gstin: parsed.data.gstin.toUpperCase(),
          stateSubdivisionCode: state.stateSubdivisionCode,
          gstStateCode: state.gstStateCode,
          ...(parsed.data.registeredAddress !== undefined
            ? { registeredAddress: parsed.data.registeredAddress }
            : {}),
          pricesIncludeTax: parsed.data.pricesIncludeTax,
          invoicePrefix: parsed.data.invoicePrefix,
          creditNotePrefix: parsed.data.creditNotePrefix,
        },
      })
    : await prisma.taxSettings.create({
        data: {
          legalName: parsed.data.legalName,
          tradeName: parsed.data.tradeName,
          gstin: parsed.data.gstin.toUpperCase(),
          stateSubdivisionCode: state.stateSubdivisionCode,
          gstStateCode: state.gstStateCode,
          registeredAddress: parsed.data.registeredAddress ?? {},
          pricesIncludeTax: parsed.data.pricesIncludeTax,
          invoicePrefix: parsed.data.invoicePrefix,
          creditNotePrefix: parsed.data.creditNotePrefix,
          isActive: true,
        },
      });

  return apiSuccess({ settings: updated });
}

export async function POST(req: NextRequest) {
  const { errorResponse } = await requireApiAdmin(["ADMIN"]);
  if (errorResponse) return errorResponse;

  const body = await req.json();
  const parsed = taxRateSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      "INVALID_TAX_RATE",
      "Check HSN code (4–8 digits), threshold, and GST rates.",
      400
    );
  }

  const category = await prisma.taxCategory.upsert({
    where: { name: parsed.data.categoryName },
    update: {},
    create: {
      name: parsed.data.categoryName,
      description: "Configurable HSN GST rate slabs for MIRA apparel.",
    },
  });

  const taxRate = await prisma.taxRate.upsert({
    where: {
      taxCategoryId_hsnCode: {
        taxCategoryId: category.id,
        hsnCode: parsed.data.hsnCode,
      },
    },
    update: {
      thresholdPaise: BigInt(parsed.data.thresholdPaise),
      rateBpsBelow: parsed.data.rateBpsBelow,
      rateBpsAbove: parsed.data.rateBpsAbove,
    },
    create: {
      taxCategoryId: category.id,
      hsnCode: parsed.data.hsnCode,
      thresholdPaise: BigInt(parsed.data.thresholdPaise),
      rateBpsBelow: parsed.data.rateBpsBelow,
      rateBpsAbove: parsed.data.rateBpsAbove,
    },
    include: { taxCategory: { select: { name: true } } },
  });

  return apiSuccess({ taxRate });
}
