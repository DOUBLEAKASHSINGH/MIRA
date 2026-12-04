import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { apiError, apiSuccess } from "@/lib/api/response";
import { getShippingProvider } from "@/lib/shipping";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ orderNumber: string }> }
) {
  const { orderNumber } = await context.params;
  const order = await prisma.order.findUnique({
    where: { orderNumber },
    select: {
      id: true,
      orderNumber: true,
      status: true,
      createdAt: true,
      fulfilmentGroups: {
        select: {
          id: true,
          status: true,
          dispatchedAt: true,
          deliveredAt: true,
          shipments: {
            select: {
              id: true,
              providerKey: true,
              awbCode: true,
              courierName: true,
              trackingUrl: true,
              status: true,
              events: {
                orderBy: { timestamp: "desc" },
              },
            },
          },
        },
      },
    },
  });

  if (!order) {
    return apiError("ORDER_NOT_FOUND", "Order not found.", 404);
  }

  // Enrich live tracking if shipment exists with no local events yet
  const provider = getShippingProvider();
  for (const fg of order.fulfilmentGroups) {
    for (const shp of fg.shipments) {
      if (shp.events.length === 0 && shp.awbCode) {
        try {
          const live = await provider.getTracking(shp.awbCode);
          shp.events = live.events.map((ev, idx) => ({
            id: `live_${idx}`,
            shipmentId: shp.id,
            externalEventId: null,
            status: ev.status,
            location: ev.location || null,
            description: ev.description,
            timestamp: ev.timestamp,
          }));
        } catch {
          // fallback silently to persisted events
        }
      }
    }
  }

  return apiSuccess({ order });
}
