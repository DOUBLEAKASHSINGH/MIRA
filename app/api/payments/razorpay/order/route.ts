import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { apiError, apiSuccess } from "@/lib/api/response";
import { toSafePaiseNumber } from "@/lib/money";

export async function POST(req: NextRequest) {
  try {
    const { orderId } = (await req.json()) as { orderId?: string };
    if (!orderId) return apiError("MISSING_ORDER_ID", "orderId required", 400);

    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) return apiError("ORDER_NOT_FOUND", "Order not found.", 404);

    const amountPaise = toSafePaiseNumber(order.grandTotalPaise);
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    let razorpayOrderId: string;
    let isTestSandbox = false;

    if (keyId && keySecret && !keyId.includes("yourTestKeyId")) {
      const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
      const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Basic ${authHeader}`,
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: "INR",
          receipt: order.orderNumber,
        }),
      });
      if (!rzpRes.ok) {
        return apiError("RAZORPAY_INIT_FAILED", "Could not initialize Razorpay order.", 502);
      }
      const rzpJson = (await rzpRes.json()) as { id: string };
      razorpayOrderId = rzpJson.id;
    } else {
      isTestSandbox = true;
      razorpayOrderId = `order_mira_test_${order.orderNumber}`;
    }

    await prisma.paymentTransaction.updateMany({
      where: { orderId: order.id, gateway: "RAZORPAY" },
      data: { gatewayOrderId: razorpayOrderId },
    });

    return apiSuccess({
      razorpayOrderId,
      amount: amountPaise,
      currency: "INR",
      keyId: keyId || "rzp_test_sandbox",
      isTestSandbox,
    });
  } catch (error) {
    return apiError(
      "PAYMENT_ORDER_ERROR",
      error instanceof Error ? error.message : "Could not initiate payment",
      500
    );
  }
}
