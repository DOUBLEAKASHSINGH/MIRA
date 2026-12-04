import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { apiError, apiSuccess } from "@/lib/api/response";
import { CATALOGUE_ROLES, requireApiAdmin } from "@/lib/auth/rbac";
import { revalidateStorefrontCatalogue } from "@/lib/catalogue/revalidate";

const catSchema = z.object({
  name: z.string().min(2).max(80),
  slug: z.string().min(2).max(100),
  description: z.string().max(400).optional(),
  bannerUrl: z.string().url().optional().or(z.literal("")),
  sortOrder: z.number().int().default(0),
  isActive: z.boolean().default(true),
});

export async function GET() {
  const { errorResponse } = await requireApiAdmin();
  if (errorResponse) return errorResponse;
  const categories = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { products: true } } },
  });
  return apiSuccess({ categories });
}

export async function POST(req: NextRequest) {
  const { errorResponse } = await requireApiAdmin(CATALOGUE_ROLES);
  if (errorResponse) return errorResponse;

  const json = await req.json();
  const parsed = catSchema.safeParse(json);
  if (!parsed.success) return apiError("INVALID_CATEGORY", "Invalid category details.", 400);

  const created = await prisma.category.create({
    data: {
      name: parsed.data.name,
      slug: parsed.data.slug.toLowerCase(),
      description: parsed.data.description || null,
      bannerUrl: parsed.data.bannerUrl || null,
      sortOrder: parsed.data.sortOrder,
      isActive: parsed.data.isActive,
    },
  });
  revalidateStorefrontCatalogue();
  return apiSuccess({ category: created }, 201);
}
