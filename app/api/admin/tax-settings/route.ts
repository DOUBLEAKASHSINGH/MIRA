import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { apiError, apiSuccess } from "@/lib/api/response";
import { requireApiAdmin } from "@/lib/auth/rbac";
import { resolveIndianState } from "@/lib/utils/state";

const taxSettingsSchema = z.object({
  legalName: z.string().min(2),
  tradeName: z.string().min(2),
  gstin: z.string().length(15),
  stateSubdivisionCode: z.string().min(4),
  pricesIncludeTax: z.boolean(),
  invoicePrefix: z.string().min(2).max(16),
  creditNotePrefix: z.string().min(2).max(16),
});

export async function GET() {
  const { errorResponse } = await requireApiAdmin(["ADMIN"]);
  if (errorResponse) return errorResponse;

  const settings = await prisma.taxSettings.findFirst({ where: { isActive: true } });
  const taxRates = await prisma.taxRate.findMany({ orderBy: { hsnCode: "asc" } });
  return apiSuccess({ settings, taxRates });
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
          registeredAddress: {},
          pricesIncludeTax: parsed.data.pricesIncludeTax,
          invoicePrefix: parsed.data.invoicePrefix,
          creditNotePrefix: parsed.data.creditNotePrefix,
          isActive: true,
        },
      });

  return apiSuccess({ settings: updated });
}
