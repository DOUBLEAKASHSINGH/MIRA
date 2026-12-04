import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAdmin } from "@/lib/auth/rbac";

export async function GET(req: NextRequest) {
  const { errorResponse } = await requireApiAdmin();
  if (errorResponse) return errorResponse;

  const shipmentId = req.nextUrl.searchParams.get("shipmentId") || "";
  const shipment = await prisma.shipment.findFirst({
    where: { OR: [{ providerShipmentId: shipmentId }, { id: shipmentId }] },
    include: {
      fulfilmentGroup: {
        include: { order: { include: { items: true } } },
      },
    },
  });

  const order = shipment?.fulfilmentGroup.order;
  const addr = (order?.shippingAddressSnapshot || {}) as {
    recipientName?: string;
    phone?: string;
    line1?: string;
    city?: string;
    stateName?: string;
    postalCode?: string;
  };

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>MIRA 4x6 Shipping Label</title>
  <style>
    body { font-family: monospace; margin: 24px; }
    .label { width: 384px; border: 2px solid #181816; padding: 16px; }
    .hdr { display: flex; justify-content: space-between; border-bottom: 2px solid #181816; padding-bottom: 8px; margin-bottom: 12px; }
    .awb { font-size: 18px; font-weight: bold; letter-spacing: 2px; border: 1px dashed #181816; padding: 8px; text-align: center; margin: 12px 0; }
    .sec { margin-bottom: 10px; font-size: 12px; line-height: 1.4; }
  </style>
</head>
<body>
  <div class="label">
    <div class="hdr">
      <strong>MIRA D2C DISPATCH</strong>
      <span>${order?.paymentMethod || "PREPAID"}</span>
    </div>
    <div class="sec">
      <strong>SHIP TO:</strong><br/>
      ${addr.recipientName || "Customer"}<br/>
      ${addr.line1 || ""}<br/>
      ${addr.city || ""}, ${addr.stateName || ""} - <strong>${addr.postalCode || ""}</strong><br/>
      Tel: +91 ${addr.phone || ""}
    </div>
    <div class="awb">
      AWB: ${shipment?.awbCode || shipmentId}<br/>
      <small>${shipment?.courierName || "MIRA Express"}</small>
    </div>
    <div class="sec">
      <strong>ORDER:</strong> ${order?.orderNumber || ""}<br/>
      <strong>FROM:</strong> MIRA Atelier, Okhla Phase III, New Delhi - 110020
    </div>
  </div>
</body>
</html>`;

  return new NextResponse(html, {
    status: 200,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
