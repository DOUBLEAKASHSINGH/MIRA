import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { formatPaiseToINR } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { OrderFulfilmentActions } from "@/components/admin/OrderFulfilmentActions";

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      items: true,
      payments: true,
      taxSnapshot: true,
      taxInvoices: true,
      fulfilmentGroups: {
        include: { shipments: true },
      },
    },
  });

  if (!order) notFound();

  const addr = order.shippingAddressSnapshot as {
    recipientName?: string;
    phone?: string;
    line1?: string;
    city?: string;
    stateName?: string;
    gstStateCode?: string;
    postalCode?: string;
  };
  const shipment = order.fulfilmentGroups[0]?.shipments[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-mira-border pb-4">
        <div>
          <Link href="/admin/orders" className="text-xs underline text-mira-ink-muted">
            ← Back to Orders
          </Link>
          <h1 className="mt-1 font-serif text-3xl">Order {order.orderNumber}</h1>
        </div>
        <div className="flex items-center gap-3">
          <Badge>{order.status}</Badge>
          {order.taxInvoices[0] && (
            <a
              href={`/api/orders/${order.orderNumber}/invoice`}
              target="_blank"
              rel="noreferrer"
              className="border border-mira-ink-primary px-3 py-1.5 text-xs uppercase tracking-widest bg-white"
            >
              GST Invoice ({order.taxInvoices[0].invoiceNumber})
            </a>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="border border-mira-border bg-white p-5 space-y-2 text-xs">
          <h3 className="uppercase tracking-widest font-semibold pb-2 border-b border-mira-border">
            Customer &amp; Delivery Address
          </h3>
          <p className="font-medium">{addr.recipientName}</p>
          <p>{addr.line1}</p>
          <p>{addr.city}, {addr.stateName} (GST {addr.gstStateCode}) - {addr.postalCode}</p>
          <p>Phone: +91 {addr.phone}</p>
        </div>

        <div className="border border-mira-border bg-white p-5 space-y-2 text-xs">
          <h3 className="uppercase tracking-widest font-semibold pb-2 border-b border-mira-border">
            Payment &amp; GST Snapshot
          </h3>
          <p>Method: <strong>{order.paymentMethod}</strong></p>
          {order.payments[0] && (
            <p>
              Gateway Tx: <code>{order.payments[0].gatewayPaymentId || order.payments[0].idempotencyKey}</code> ({order.payments[0].status})
            </p>
          )}
          {order.taxSnapshot && (
            <p>
              Tax Regime: {order.taxSnapshot.taxRegime} · Taxable {formatPaiseToINR(order.taxSnapshot.taxableValuePaise, true)} · Tax {formatPaiseToINR(order.taxSnapshot.totalTaxPaise, true)}
            </p>
          )}
          <p className="text-sm font-semibold pt-1">
            Grand Total: {formatPaiseToINR(order.grandTotalPaise)}
          </p>
        </div>
      </div>

      <div className="border border-mira-border bg-white overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-mira-surface border-b border-mira-border uppercase text-[11px]">
            <tr>
              <th className="p-3">Garment</th>
              <th className="p-3">SKU</th>
              <th className="p-3">HSN</th>
              <th className="p-3">Qty</th>
              <th className="p-3">Line Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-mira-border">
            {order.items.map((oi) => (
              <tr key={oi.id}>
                <td className="p-3 font-medium">
                  {oi.productNameSnapshot} ({oi.colourSnapshot} / {oi.sizeSnapshot})
                </td>
                <td className="p-3">{oi.skuSnapshot}</td>
                <td className="p-3">{oi.hsnCodeSnapshot}</td>
                <td className="p-3 tabular-nums">{oi.quantity}</td>
                <td className="p-3 tabular-nums">{formatPaiseToINR(oi.lineTotalPaise)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <OrderFulfilmentActions
        orderId={order.id}
        hasShipment={Boolean(shipment)}
        labelUrl={shipment?.labelUrl}
        awbCode={shipment?.awbCode}
        initialNotes={order.internalNotes}
      />
    </div>
  );
}
