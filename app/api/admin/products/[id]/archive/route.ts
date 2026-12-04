import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { apiError, apiSuccess } from "@/lib/api/response";
import { CATALOGUE_ROLES, requireApiAdmin } from "@/lib/auth/rbac";
import { revalidateStorefrontCatalogue } from "@/lib/catalogue/revalidate";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApiAdmin(CATALOGUE_ROLES);
  if (errorResponse || !user) return errorResponse!;

  const { id } = await context.params;
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) return apiError("NOT_FOUND", "Product not found.", 404);

  const archived = await prisma.product.update({
    where: { id },
    data: { status: "ARCHIVED" },
  });

  await prisma.adminAuditLog.create({
    data: {
      userId: user.id,
      action: "ARCHIVE_PRODUCT",
      entityType: "Product",
      entityId: id,
    },
  });

  revalidateStorefrontCatalogue(archived.slug);
  return apiSuccess({ product: archived, revalidated: true });
}
