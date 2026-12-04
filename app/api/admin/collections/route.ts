import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { apiError, apiSuccess } from "@/lib/api/response";
import { CATALOGUE_ROLES, requireApiAdmin } from "@/lib/auth/rbac";
import { revalidateStorefrontCatalogue } from "@/lib/catalogue/revalidate";

const colSchema = z.object({
  name: z.string().min(2).max(100),
  slug: z.string().min(2).max(120),
  description: z.string().max(500).optional(),
  heroImageUrl: z.string().url().optional().or(z.literal("")),
  sortOrder: z.number().int().default(0),
  isActive: z.boolean().default(true),
});

export async function GET() {
  const { errorResponse } = await requireApiAdmin();
  if (errorResponse) return errorResponse;
  const collections = await prisma.collection.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { products: true } } },
  });
  return apiSuccess({ collections });
}

export async function POST(req: NextRequest) {
  const { errorResponse } = await requireApiAdmin(CATALOGUE_ROLES);
  if (errorResponse) return errorResponse;

  const json = await req.json();
  const parsed = colSchema.safeParse(json);
  if (!parsed.success) return apiError("INVALID_COLLECTION", "Invalid collection details.", 400);

  const created = await prisma.collection.create({
    data: {
      name: parsed.data.name,
      slug: parsed.data.slug.toLowerCase(),
      description: parsed.data.description || null,
      heroImageUrl: parsed.data.heroImageUrl || null,
      sortOrder: parsed.data.sortOrder,
      isActive: parsed.data.isActive,
    },
  });
  revalidateStorefrontCatalogue();
  return apiSuccess({ collection: created }, 201);
}

export async function PUT(req: NextRequest) {
  const { errorResponse } = await requireApiAdmin(CATALOGUE_ROLES);
  if (errorResponse) return errorResponse;

  const body = (await req.json()) as { id?: string; isActive?: boolean };
  if (!body.id) return apiError("MISSING_ID", "Collection id required.", 400);

  const updated = await prisma.collection.update({
    where: { id: body.id },
    data: { ...(body.isActive !== undefined ? { isActive: body.isActive } : {}) },
  });
  revalidateStorefrontCatalogue();
  return apiSuccess({ collection: updated });
}
