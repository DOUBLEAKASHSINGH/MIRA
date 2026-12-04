import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { apiError, apiSuccess } from "@/lib/api/response";
import { requireApiAdmin } from "@/lib/auth/rbac";

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireApiAdmin();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const { internalNotes } = (await req.json()) as { internalNotes?: string };
  if (typeof internalNotes !== "string") {
    return apiError("INVALID_NOTES", "Notes must be text.", 400);
  }

  const order = await prisma.order.update({
    where: { id },
    data: { internalNotes },
    select: { id: true, internalNotes: true },
  });

  return apiSuccess({ order });
}
