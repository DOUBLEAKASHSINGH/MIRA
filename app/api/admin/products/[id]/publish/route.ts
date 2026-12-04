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
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      images: true,
      variants: { where: { isActive: true } },
    },
  });

  if (!product) return apiError("NOT_FOUND", "Product not found.", 404);

  const issues: Array<{ field: string; issue: string }> = [];
  if (!product.shortDescription?.trim()) {
    issues.push({ field: "shortDescription", issue: "Short description is required before publishing." });
  }
  if (!product.fullDescription?.trim()) {
    issues.push({ field: "fullDescription", issue: "Full editorial description is required before publishing." });
  }
  if (!product.images.some((i) => i.isPrimary)) {
    issues.push({ field: "images", issue: "Upload at least 1 image and mark a primary 3:4 hero photo." });
  }
  if (!product.variants.some((v) => v.isActive && v.sellingPricePaise > 0n)) {
    issues.push({ field: "variants", issue: "Configure at least 1 active SKU variant with a valid price." });
  }

  if (issues.length > 0) {
    return apiError(
      "PUBLISH_VALIDATION_FAILED",
      "Product cannot be published until all required items are complete.",
      400,
      issues
    );
  }

  const published = await prisma.product.update({
    where: { id },
    data: {
      status: "ACTIVE",
      publishedAt: product.publishedAt || new Date(),
    },
  });

  await prisma.adminAuditLog.create({
    data: {
      userId: user.id,
      action: "PUBLISH_PRODUCT",
      entityType: "Product",
      entityId: id,
      detailsJson: { slug: published.slug },
    },
  });

  // Trigger instant on-demand cache revalidation (Zero redeployment needed!)
  revalidateStorefrontCatalogue(published.slug);

  return apiSuccess({ product: published, revalidated: true });
}
