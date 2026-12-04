import crypto from "crypto";
import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { apiError, apiSuccess } from "@/lib/api/response";
import { sendPasswordResetEmail } from "@/lib/email/resend";

const forgotSchema = z.object({
  email: z.string().email(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = forgotSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("INVALID_EMAIL", "Please enter a valid email address.", 400);
    }

    const email = parsed.data.email.trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });

    if (user) {
      const token = crypto.randomBytes(24).toString("hex");
      const expires = new Date(Date.now() + 15 * 60 * 1000);
      await prisma.verificationToken.create({
        data: {
          identifier: email,
          token,
          expires,
        },
      });
      void sendPasswordResetEmail({ email, resetToken: token });
    }

    return apiSuccess({
      message:
        "If an account exists for that email, a password reset link has been issued (15-minute expiry).",
    });
  } catch (error) {
    return apiError(
      "FORGOT_PASSWORD_ERROR",
      error instanceof Error ? error.message : "Failed to initiate reset",
      500
    );
  }
}
