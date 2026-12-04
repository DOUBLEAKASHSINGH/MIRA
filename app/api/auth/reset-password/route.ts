import bcrypt from "bcryptjs";
import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { apiError, apiSuccess } from "@/lib/api/response";

const resetSchema = z.object({
  token: z.string().min(10),
  password: z.string().min(8).max(100),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = resetSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("INVALID_INPUT", "Invalid reset token or password.", 400);
    }

    const record = await prisma.verificationToken.findUnique({
      where: { token: parsed.data.token },
    });

    if (!record || record.expires < new Date()) {
      return apiError("EXPIRED_TOKEN", "This reset token is invalid or has expired.", 400);
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    await prisma.$transaction([
      prisma.user.update({
        where: { email: record.identifier },
        data: { passwordHash },
      }),
      prisma.verificationToken.delete({ where: { token: record.token } }),
    ]);

    return apiSuccess({ updated: true });
  } catch (error) {
    return apiError(
      "RESET_PASSWORD_ERROR",
      error instanceof Error ? error.message : "Could not reset password",
      500
    );
  }
}
