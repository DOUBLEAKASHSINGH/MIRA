import crypto from "crypto";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { apiError, apiSuccess } from "@/lib/api/response";
import { issueTaxInvoiceForOrder } from "@/lib/invoicing";
import { resolveRequestCart } from "@/lib/cart/session";
import { sendOrderConfirmationEmail } from "@/lib/email/resend";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      orderId?: string;
      razorpayPaymentId?: string;
      razorpayOrderId?: string;
      razorpaySignature?: string;
      isTestSandbox?: boolean;
    };

    if (!body.orderId || !body.razorpayOrderId || !body.razorpayPaymentId) {
      return apiError("INVALID_VERIFICATION", "Missing Razorpay verification fields.", 400);
    }

    // Idempotency check: if already verified & captured, return success immediately
    const existingCaptured = await prisma.paymentTransaction.findFirst({
      where: {
        orderId: body.orderId,
        gatewayPaymentId: body.razorpayPaymentId,
        status: "CAPTURED",
      },
      include: { order: { select: { orderNumber: true } } },
    });
    if (existingCaptured) {
      return apiSuccess({
        verified: true,
        idempotent: true,
        orderNumber: existingCaptured.order.orderNumber,
      });
    }

    const secret = process.env.RAZORPAY_KEY_SECRET;
    const sandboxBypass =
      body.isTestSandbox &&
      (!secret || secret.includes("yourRazorpayTestKeySecret")) &&
      body.razorpayOrderId.startsWith("order_mira_test_");

    if (!sandboxBypass) {
      if (!secret || !body.razorpaySignature) {
        return apiError("MISSING_SIGNATURE", "Payment signature required.", 400);
      }
      const expected = crypto
        .createHmac("sha256", secret)
        .update(`${body.razorpayOrderId}|${body.razorpayPaymentId}`)
        .digest("hex");

      const expectedBuf = Buffer.from(expected);
      const providedBuf = Buffer.from(body.razorpaySignature);
      const match =
        expectedBuf.length === providedBuf.length &&
        crypto.timingSafeEqual(expectedBuf, providedBuf);

      if (!match) {
        return apiError("INVALID_SIGNATURE", "Payment signature verification failed.", 400);
      }
    }

    const order = await prisma.$transaction(async (tx) => {
      const updatedOrder = await tx.order.update({
        where: { id: body.orderId },
        data: { status: "CONFIRMED" },
      });

      await tx.paymentTransaction.updateMany({
        where: { orderId: updatedOrder.id, gateway: "RAZORPAY" },
        data: {
          gatewayPaymentId: body.razorpayPaymentId,
          status: "CAPTURED",
        },
      });

      await issueTaxInvoiceForOrder(tx, updatedOrder.id);
      return updatedOrder;
    });

    const { cart } = await resolveRequestCart(false);
    if (cart) {
      await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
      await prisma.cart.update({
        where: { id: cart.id },
        data: { couponCode: null },
      });
    }

    // Trigger asynchronous order confirmation email with attached GST Tax Invoice
    void sendOrderConfirmationEmail(order.id);

    return apiSuccess({ verified: true, orderNumber: order.orderNumber });
  } catch (error) {
    return apiError(
      "PAYMENT_VERIFY_FAILED",
      error instanceof Error ? error.message : "Payment verification failed",
      500
    );
  }
}
