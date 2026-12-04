import crypto from "crypto";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { apiError, apiSuccess } from "@/lib/api/response";
import { getShippingProvider } from "@/lib/shipping";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider: providerKey } = await context.params;
  const rawBody = await req.text();
  const provider = getShippingProvider();

  const verification = await provider.verifyWebhook(req.headers, rawBody);
  if (!verification.verified || !verification.externalEventId) {
    return apiError("INVALID_WEBHOOK", "Shipping webhook verification failed.", 401);
  }

  const existing = await prisma.webhookEvent.findUnique({
    where: { externalEventId: verification.externalEventId },
  });
  if (existing) {
    return apiSuccess({ deduplicated: true });
  }

  const shipment = await prisma.shipment.findFirst({
    where: verification.awbCode
      ? { awbCode: verification.awbCode }
      : { providerShipmentId: verification.providerShipmentId },
    include: { fulfilmentGroup: true },
  });

  await prisma.$transaction(async (tx) => {
    await tx.webhookEvent.create({
      data: {
        provider: providerKey,
        externalEventId: verification.externalEventId!,
        orderId: shipment?.fulfilmentGroup.orderId || null,
        payloadHash: crypto.createHash("sha256").update(rawBody).digest("hex"),
        status: "PROCESSED",
      },
    });

    if (shipment && verification.normalizedStatus) {
      await tx.shipment.update({
        where: { id: shipment.id },
        data: { status: verification.normalizedStatus },
      });

      await tx.shipmentEvent.create({
        data: {
          shipmentId: shipment.id,
          externalEventId: verification.externalEventId,
          status: verification.normalizedStatus,
          description: verification.description || verification.normalizedStatus,
          timestamp: verification.eventTimestamp || new Date(),
        },
      });

      if (verification.normalizedStatus === "DELIVERED") {
        await tx.fulfilmentGroup.update({
          where: { id: shipment.fulfilmentGroupId },
          data: { status: "DELIVERED", deliveredAt: new Date() },
        });
        await tx.order.update({
          where: { id: shipment.fulfilmentGroup.orderId },
          data: { status: "DELIVERED" },
        });
      }
    }
  });

  return apiSuccess({ processed: true });
}
