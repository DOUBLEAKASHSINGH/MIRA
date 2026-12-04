import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { apiError, apiSuccess } from "@/lib/api/response";
import { requireApiUser } from "@/lib/auth/rbac";
import {
  isValidIndianPhone,
  isValidIndianPostalCode,
  resolveIndianState,
} from "@/lib/utils/state";

const addressSchema = z.object({
  label: z.string().min(1).max(30).default("Home"),
  recipientName: z.string().min(2).max(100),
  phone: z.string(),
  line1: z.string().min(3).max(200),
  line2: z.string().max(200).optional(),
  city: z.string().min(2).max(80),
  stateSubdivisionCode: z.string().min(4).max(10),
  postalCode: z.string(),
  isDefault: z.boolean().optional(),
});

export async function GET() {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  const addresses = await prisma.address.findMany({
    where: { userId: user.id },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
  });

  return apiSuccess({ addresses });
}

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await req.json();
    const parsed = addressSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("INVALID_ADDRESS", "Please complete all required address fields.", 400);
    }

    if (!isValidIndianPhone(parsed.data.phone)) {
      return apiError("INVALID_PHONE", "Enter a valid 10-digit Indian mobile number.", 400);
    }
    if (!isValidIndianPostalCode(parsed.data.postalCode)) {
      return apiError("INVALID_PIN", "Enter a valid 6-digit Indian PIN code.", 400);
    }

    const state = resolveIndianState({
      stateSubdivisionCode: parsed.data.stateSubdivisionCode,
    });

    const address = await prisma.$transaction(async (tx) => {
      if (parsed.data.isDefault) {
        await tx.address.updateMany({
          where: { userId: user.id },
          data: { isDefault: false },
        });
      }

      return tx.address.create({
        data: {
          userId: user.id,
          label: parsed.data.label,
          recipientName: parsed.data.recipientName,
          phone: parsed.data.phone.replace(/\D/g, "").slice(-10),
          line1: parsed.data.line1,
          line2: parsed.data.line2 || null,
          city: parsed.data.city,
          stateSubdivisionCode: state.stateSubdivisionCode,
          gstStateCode: state.gstStateCode,
          postalCode: parsed.data.postalCode.trim(),
          countryCode: "IN",
          isDefault: Boolean(parsed.data.isDefault),
        },
      });
    });

    return apiSuccess({ address }, 201);
  } catch (error) {
    return apiError(
      "ADDRESS_CREATE_FAILED",
      error instanceof Error ? error.message : "Could not save address",
      500
    );
  }
}

export async function DELETE(req: NextRequest) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return apiError("MISSING_ID", "Address id required.", 400);

  await prisma.address.deleteMany({
    where: { id, userId: user.id },
  });

  return apiSuccess({ deleted: true });
}
