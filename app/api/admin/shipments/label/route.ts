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
  <title>MIRA 4x6 Thermal Shipping Label — ${shipment?.awbCode || shipmentId}</title>
  <style>
    @page { size: 4in 6in; margin: 0.15in; }
    body { font-family: monospace; margin: 16px; color: #181816; }
    .toolbar { margin-bottom: 16px; }
    .btn { background: #181816; color: #F7F5F0; border: none; padding: 8px 16px; cursor: pointer; font-family: sans-serif; font-size: 12px; letter-spacing: 0.1em; text-transform: uppercase; }
    .label { width: 360px; border: 2px solid #181816; padding: 14px; }
    .hdr { display: flex; justify-content: space-between; border-bottom: 2px solid #181816; padding-bottom: 8px; margin-bottom: 12px; }
    .awb { font-size: 17px; font-weight: bold; letter-spacing: 1.5px; border: 1px dashed #181816; padding: 10px; text-align: center; margin: 12px 0; }
    .sec { margin-bottom: 10px; font-size: 12px; line-height: 1.45; }
    @media print { .toolbar { display: none; } body { margin: 0; } }
  </style>
</head>
<body>
  <div class="toolbar">
    <button class="btn" onclick="window.print()">Print / Save 4×6 Thermal PDF</button>
  </div>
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
      <strong>ITEMS:</strong> ${order?.items.map((i) => `${i.skuSnapshot} × ${i.quantity}`).join(", ") || ""}<br/>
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
