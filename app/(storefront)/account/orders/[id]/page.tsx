import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { requirePageUser } from "@/lib/auth/rbac";
import { formatPaiseToINR } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { ReturnRequestForm } from "@/components/storefront/ReturnRequestForm";

export default async function AccountOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requirePageUser();

  const order = await prisma.order.findFirst({
    where: { id, userId: user.id },
    select: {
      id: true,
      orderNumber: true,
      status: true,
      paymentMethod: true,
      subtotalPaise: true,
      discountPaise: true,
      shippingChargePaise: true,
      taxTotalPaise: true,
      grandTotalPaise: true,
      shippingAddressSnapshot: true,
      createdAt: true,
      items: {
        select: {
          id: true,
          productNameSnapshot: true,
          skuSnapshot: true,
          colourSnapshot: true,
          sizeSnapshot: true,
          quantity: true,
          lineTotalPaise: true,
        },
      },
      taxSnapshot: {
        select: {
          taxRegime: true,
          cgstPaise: true,
          sgstPaise: true,
          igstPaise: true,
          taxableValuePaise: true,
        },
      },
      taxInvoices: {
        select: { id: true, invoiceNumber: true },
      },
      fulfilmentGroups: {
        select: {
          id: true,
          status: true,
          shipments: {
            select: {
              awbCode: true,
              courierName: true,
              status: true,
              trackingUrl: true,
              events: { orderBy: { timestamp: "desc" } },
            },
          },
        },
      },
      returnRequests: {
        select: { id: true, type: true, status: true, reason: true, createdAt: true },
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
    postalCode?: string;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-mira-border pb-4">
        <div>
          <Link href="/account/orders" className="text-xs underline text-mira-ink-muted">
            ← Back to Orders
          </Link>
          <h2 className="mt-1 font-serif text-2xl">Order {order.orderNumber}</h2>
        </div>
        <div className="flex items-center gap-3">
          <Badge>{order.status}</Badge>
          {order.taxInvoices[0] && (
            <a
              href={`/api/orders/${order.orderNumber}/invoice`}
              target="_blank"
              rel="noreferrer"
              className="border border-mira-ink-primary px-3 py-1.5 text-xs uppercase tracking-widest hover:bg-mira-surface"
            >
              View GST Invoice ({order.taxInvoices[0].invoiceNumber})
            </a>
          )}
        </div>
      </div>

      {/* Items */}
      <div className="border border-mira-border bg-white p-5 space-y-4">
        <h3 className="text-xs uppercase tracking-widest font-semibold">
          Ordered Garments
        </h3>
        <div className="divide-y divide-mira-border">
          {order.items.map((item) => (
            <div key={item.id} className="flex justify-between py-3 text-xs">
              <div>
                <p className="font-medium text-mira-ink-primary">
                  {item.productNameSnapshot}
                </p>
                <p className="text-mira-ink-secondary">
                  {item.colourSnapshot} / Size {item.sizeSnapshot} · Qty {item.quantity} · SKU {item.skuSnapshot}
                </p>
              </div>
              <span className="font-semibold tabular-nums">
                {formatPaiseToINR(item.lineTotalPaise)}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Address & Totals + Tax */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="border border-mira-border bg-white p-5 space-y-2 text-xs">
          <h3 className="uppercase tracking-widest font-semibold pb-2 border-b border-mira-border">
            Delivery Address
          </h3>
          <p className="font-medium">{addr.recipientName}</p>
          <p>{addr.line1}</p>
          <p>{addr.city}, {addr.stateName} - {addr.postalCode}</p>
          <p>Phone: +91 {addr.phone}</p>
        </div>

        <div className="border border-mira-border bg-white p-5 space-y-2 text-xs">
          <h3 className="uppercase tracking-widest font-semibold pb-2 border-b border-mira-border">
            Payment &amp; GST Summary
          </h3>
          <div className="flex justify-between">
            <span className="text-mira-ink-secondary">Subtotal</span>
            <span className="tabular-nums">{formatPaiseToINR(order.subtotalPaise)}</span>
          </div>
          {order.discountPaise > 0n && (
            <div className="flex justify-between text-mira-success">
              <span>Discount</span>
              <span className="tabular-nums">-{formatPaiseToINR(order.discountPaise)}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-mira-ink-secondary">Shipping</span>
            <span className="tabular-nums">
              {order.shippingChargePaise === 0n
                ? "Free"
                : formatPaiseToINR(order.shippingChargePaise)}
            </span>
          </div>
          {order.taxSnapshot && (
            <div className="text-[11px] text-mira-ink-muted pt-1">
              GST ({order.taxSnapshot.taxRegime}):{" "}
              {order.taxSnapshot.taxRegime === "INTRA_STATE"
                ? `CGST ${formatPaiseToINR(order.taxSnapshot.cgstPaise, true)} + SGST ${formatPaiseToINR(order.taxSnapshot.sgstPaise, true)}`
                : `IGST ${formatPaiseToINR(order.taxSnapshot.igstPaise, true)}`}
            </div>
          )}
          <div className="flex justify-between border-t border-mira-border pt-2 font-semibold text-sm">
            <span>Grand Total</span>
            <span className="tabular-nums">{formatPaiseToINR(order.grandTotalPaise)}</span>
          </div>
        </div>
      </div>

      {/* Live Fulfilment & Courier Tracking */}
      <div className="border border-mira-border bg-white p-5 space-y-3">
        <h3 className="text-xs uppercase tracking-widest font-semibold">
          Courier Tracking (Dispatched from MIRA Facility)
        </h3>
        {order.fulfilmentGroups.every((fg) => fg.shipments.length === 0) ? (
          <p className="text-xs text-mira-ink-secondary">
            Parcel is being prepared at MIRA&apos;s New Delhi warehouse. AWB tracking will appear once dispatched.
          </p>
        ) : (
          order.fulfilmentGroups.map((fg) =>
            fg.shipments.map((s) => (
              <div key={s.awbCode} className="space-y-2 text-xs border-t border-mira-border pt-3">
                <div className="flex items-center justify-between">
                  <span>
                    <strong>{s.courierName}</strong> · AWB:{" "}
                    <code className="bg-mira-surface px-1.5 py-0.5">{s.awbCode}</code>
                  </span>
                  <Badge variant="outline">{s.status}</Badge>
                </div>
                {s.events.map((ev) => (
                  <div key={ev.id} className="pl-3 border-l-2 border-mira-bronze text-mira-ink-secondary">
                    <span className="font-medium text-mira-ink-primary">{ev.status}</span> — {ev.description}
                    {ev.location ? ` (${ev.location})` : ""}
                  </div>
                ))}
              </div>
            ))
          )
        )}
      </div>

      {/* Existing Return Requests */}
      {order.returnRequests.length > 0 && (
        <div className="border border-mira-border bg-white p-5 space-y-2 text-xs">
          <h3 className="uppercase tracking-widest font-semibold">Return / Exchange Cases</h3>
          {order.returnRequests.map((rr) => (
            <div key={rr.id} className="flex justify-between py-1">
              <span>{rr.type} — {rr.reason}</span>
              <Badge variant="outline">{rr.status}</Badge>
            </div>
          ))}
        </div>
      )}

      {/* Return / Exchange Submission */}
      {order.status !== "CANCELLED" && order.items.length > 0 && (
        <ReturnRequestForm
          orderId={order.id}
          items={order.items.map((i) => ({
            id: i.id,
            label: `${i.productNameSnapshot} (${i.colourSnapshot}/${i.sizeSnapshot})`,
            quantity: i.quantity,
          }))}
        />
      )}
    </div>
  );
}
