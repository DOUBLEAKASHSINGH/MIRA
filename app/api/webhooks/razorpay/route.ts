import crypto from "crypto";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { apiError, apiSuccess } from "@/lib/api/response";
import { issueTaxInvoiceForOrder } from "@/lib/invoicing";
import { releaseReservedStockAtomic } from "@/services/inventory.service";
import { sendOrderConfirmationEmail } from "@/lib/email/resend";

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-razorpay-signature") || "";
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || "";

  if (webhookSecret && !webhookSecret.includes("yourRazorpayWebhookSecret")) {
    const expected = crypto
      .createHmac("sha256", webhookSecret)
      .update(rawBody)
      .digest("hex");
    const a = Buffer.from(expected);
    const b = Buffer.from(signature);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return apiError("INVALID_WEBHOOK_SIGNATURE", "Signature mismatch", 401);
    }
  }

  try {
    const payload = JSON.parse(rawBody) as {
      event: string;
      payload?: {
        payment?: { entity?: { id?: string; order_id?: string } };
      };
    };
    const eventId =
      req.headers.get("x-razorpay-event-id") ||
      `rzp_${crypto.createHash("sha256").update(rawBody).digest("hex").slice(0, 20)}`;

    // Idempotency check
    const existing = await prisma.webhookEvent.findUnique({
      where: { externalEventId: eventId },
    });
    if (existing) {
      return apiSuccess({ deduplicated: true });
    }

    const rzpOrderId = payload.payload?.payment?.entity?.order_id;
    const rzpPaymentId = payload.payload?.payment?.entity?.id;

    const paymentTx = rzpOrderId
      ? await prisma.paymentTransaction.findFirst({
          where: { gatewayOrderId: rzpOrderId },
          include: { order: { include: { items: true } } },
        })
      : null;

    await prisma.$transaction(async (tx) => {
      await tx.webhookEvent.create({
        data: {
          provider: "razorpay",
          externalEventId: eventId,
          orderId: paymentTx?.orderId || null,
          payloadHash: crypto.createHash("sha256").update(rawBody).digest("hex"),
          status: "PROCESSED",
        },
      });

      if (!paymentTx) return;

      if (payload.event === "payment.captured") {
        await tx.paymentTransaction.update({
          where: { id: paymentTx.id },
          data: { status: "CAPTURED", gatewayPaymentId: rzpPaymentId },
        });
        await tx.order.update({
          where: { id: paymentTx.orderId },
          data: { status: "CONFIRMED" },
        });
        await issueTaxInvoiceForOrder(tx, paymentTx.orderId);
      } else if (payload.event === "payment.failed") {
        await tx.paymentTransaction.update({
          where: { id: paymentTx.id },
          data: { status: "FAILED" },
        });
        if (paymentTx.order.status === "PENDING_PAYMENT") {
          await tx.order.update({
            where: { id: paymentTx.orderId },
            data: { status: "CANCELLED" },
          });
          for (const oi of paymentTx.order.items) {
            await releaseReservedStockAtomic(tx, {
              productVariantId: oi.productVariantId,
              quantity: oi.quantity,
              referenceId: paymentTx.order.orderNumber,
            });
          }
        }
      }
    });

    if (payload.event === "payment.captured" && paymentTx) {
      void sendOrderConfirmationEmail(paymentTx.orderId);
    }

    return apiSuccess({ processed: true });
  } catch (error) {
    return apiError(
      "WEBHOOK_ERROR",
      error instanceof Error ? error.message : "Failed to ingest webhook",
      400
    );
  }
}
