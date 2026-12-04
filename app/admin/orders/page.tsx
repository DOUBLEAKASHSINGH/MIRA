import Link from "next/link";
import { OrderStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { formatPaiseToINR } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

const ORDER_STATUSES: OrderStatus[] = [
  "PENDING_PAYMENT",
  "CONFIRMED",
  "PROCESSING",
  "PARTIALLY_FULFILLED",
  "FULFILLED",
  "DELIVERED",
  "CANCELLED",
];

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const sp = await searchParams;
  const activeStatus = sp.status?.toUpperCase() as OrderStatus | undefined;
  const q = sp.q?.trim() || "";

  const where: Prisma.OrderWhereInput = {};
  if (activeStatus && ORDER_STATUSES.includes(activeStatus)) {
    where.status = activeStatus;
  }
  if (q) {
    where.OR = [
      { orderNumber: { contains: q, mode: "insensitive" } },
      { guestEmail: { contains: q, mode: "insensitive" } },
      { user: { name: { contains: q, mode: "insensitive" } } },
    ];
  }

  const orders = process.env.DATABASE_URL
    ? await prisma.order.findMany({
        where,
        orderBy: { createdAt: "desc" },
        include: {
          items: { select: { id: true } },
          fulfilmentGroups: {
            include: { shipments: { select: { awbCode: true, courierName: true } } },
          },
        },
      })
    : [];

  return (
    <div className="space-y-6">
      <div className="border-b border-mira-border pb-4">
        <h1 className="font-serif text-3xl">Orders &amp; MIRA Fulfilment</h1>
        <p className="text-xs text-mira-ink-secondary">
          All customer orders are packed and dispatched directly from MIRA&apos;s New Delhi warehouse.
        </p>
      </div>

      {/* Search & Status Filter */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1.5">
          <Link
            href="/admin/orders"
            className={`px-3 py-1.5 text-[11px] uppercase tracking-wider border ${
              !activeStatus
                ? "bg-mira-ink-primary text-mira-canvas border-mira-ink-primary"
                : "bg-white border-mira-border"
            }`}
          >
            All
          </Link>
          {ORDER_STATUSES.map((st) => (
            <Link
              key={st}
              href={`/admin/orders?status=${st}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
              className={`px-3 py-1.5 text-[11px] uppercase tracking-wider border ${
                activeStatus === st
                  ? "bg-mira-ink-primary text-mira-canvas border-mira-ink-primary"
                  : "bg-white border-mira-border"
              }`}
            >
              {st}
            </Link>
          ))}
        </div>

        <form method="GET" action="/admin/orders" className="flex gap-2">
          {activeStatus && <input type="hidden" name="status" value={activeStatus} />}
          <input
            type="text"
            name="q"
            defaultValue={q}
            placeholder="Search order # (e.g. MR-2612)..."
            className="border border-mira-border bg-white px-3 py-1.5 text-xs w-56"
          />
          <button
            type="submit"
            className="bg-mira-ink-primary text-mira-canvas px-3.5 py-1.5 text-xs uppercase tracking-widest"
          >
            Search
          </button>
        </form>
      </div>

      <div className="border border-mira-border bg-white overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-mira-surface border-b border-mira-border uppercase text-[11px]">
            <tr>
              <th className="p-3.5">Order #</th>
              <th className="p-3.5">Date</th>
              <th className="p-3.5">Customer / City</th>
              <th className="p-3.5">Payment</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5">AWB / Courier</th>
              <th className="p-3.5">Total</th>
              <th className="p-3.5">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-mira-border">
            {orders.map((ord) => {
              const addr = ord.shippingAddressSnapshot as {
                recipientName?: string;
                city?: string;
              };
              const shipment = ord.fulfilmentGroups[0]?.shipments[0];
              return (
                <tr key={ord.id} className="hover:bg-mira-canvas/40">
                  <td className="p-3.5 font-semibold">{ord.orderNumber}</td>
                  <td className="p-3.5 text-mira-ink-muted">
                    {ord.createdAt.toLocaleDateString("en-IN")}
                  </td>
                  <td className="p-3.5">
                    {addr.recipientName || "Guest"} ({addr.city || ""})
                  </td>
                  <td className="p-3.5">{ord.paymentMethod}</td>
                  <td className="p-3.5">
                    <Badge
                      variant={
                        ord.status === "CONFIRMED" || ord.status === "DELIVERED"
                          ? "success"
                          : "secondary"
                      }
                    >
                      {ord.status}
                    </Badge>
                  </td>
                  <td className="p-3.5">
                    {shipment ? `${shipment.awbCode} (${shipment.courierName})` : "Pending Dispatch"}
                  </td>
                  <td className="p-3.5 tabular-nums font-medium">
                    {formatPaiseToINR(ord.grandTotalPaise)}
                  </td>
                  <td className="p-3.5">
                    <Link href={`/admin/orders/${ord.id}`} className="underline font-medium">
                      Manage
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
