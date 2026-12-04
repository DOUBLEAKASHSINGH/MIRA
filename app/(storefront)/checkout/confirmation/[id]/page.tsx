import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, FileText } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { formatPaiseToINR } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export default async function OrderConfirmationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: orderNumber } = await params;

  const order = await prisma.order.findUnique({
    where: { orderNumber },
    select: {
      orderNumber: true,
      status: true,
      paymentMethod: true,
      grandTotalPaise: true,
      createdAt: true,
      items: {
        select: {
          id: true,
          productNameSnapshot: true,
          colourSnapshot: true,
          sizeSnapshot: true,
          quantity: true,
          lineTotalPaise: true,
        },
      },
      taxInvoices: {
        select: { invoiceNumber: true },
      },
    },
  });

  if (!order) notFound();

  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <div className="border border-mira-border bg-white p-8 space-y-6 text-center">
        <CheckCircle2 className="h-12 w-12 mx-auto text-mira-success" />
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-mira-bronze">
            Order Confirmed
          </p>
          <h1 className="mt-1 font-serif text-3xl sm:text-4xl">
            Thank you for choosing MIRA
          </h1>
          <p className="mt-2 text-xs text-mira-ink-secondary">
            Order <strong>{order.orderNumber}</strong> · Status: {order.status} ·{" "}
            {order.paymentMethod}
          </p>
        </div>

        <div className="border-t border-b border-mira-border py-4 text-left space-y-2 text-xs">
          {order.items.map((item) => (
            <div key={item.id} className="flex justify-between">
              <span>
                {item.productNameSnapshot} ({item.colourSnapshot} / {item.sizeSnapshot}) × {item.quantity}
              </span>
              <span className="tabular-nums font-medium">
                {formatPaiseToINR(item.lineTotalPaise)}
              </span>
            </div>
          ))}
          <div className="flex justify-between pt-2 border-t border-mira-border font-semibold text-sm">
            <span>Total Paid</span>
            <span className="tabular-nums">{formatPaiseToINR(order.grandTotalPaise)}</span>
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          {order.taxInvoices[0] && (
            <a
              href={`/api/orders/${order.orderNumber}/invoice`}
              target="_blank"
              rel="noreferrer"
            >
              <Button variant="outline" className="gap-1.5">
                <FileText className="h-4 w-4" /> GST Invoice ({order.taxInvoices[0].invoiceNumber})
              </Button>
            </a>
          )}
          <Link href="/account/orders">
            <Button>Track Order</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
