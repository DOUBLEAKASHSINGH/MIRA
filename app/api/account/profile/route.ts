import bcrypt from "bcryptjs";
import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { apiError, apiSuccess } from "@/lib/api/response";
import { requireApiUser } from "@/lib/auth/rbac";

const profileSchema = z.object({
  name: z.string().min(2).max(80),
  phone: z.string().optional(),
  newPassword: z.string().min(8).max(100).optional(),
});

export async function GET() {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  const record = await prisma.user.findUnique({
    where: { id: user.id },
    select: { id: true, name: true, email: true, phone: true, role: true, createdAt: true },
  });

  return apiSuccess({ profile: record });
}

export async function PUT(req: NextRequest) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  const body = await req.json();
  const parsed = profileSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("INVALID_PROFILE", "Please check your profile inputs.", 400);
  }

  const updateData: { name: string; phone?: string | null; passwordHash?: string } = {
    name: parsed.data.name.trim(),
  };

  if (parsed.data.phone !== undefined) {
    updateData.phone = parsed.data.phone.replace(/\D/g, "").slice(-10) || null;
  }
  if (parsed.data.newPassword) {
    updateData.passwordHash = await bcrypt.hash(parsed.data.newPassword, 10);
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: updateData,
    select: { id: true, name: true, email: true, phone: true, role: true },
  });

  return apiSuccess({ profile: updated });
}
