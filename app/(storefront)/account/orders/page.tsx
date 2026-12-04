import Link from "next/link";
import { prisma } from "@/lib/db/prisma";
import { requirePageUser } from "@/lib/auth/rbac";
import { formatPaiseToINR } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export default async function AccountOrdersPage() {
  const user = await requirePageUser();
  const orders = await prisma.order.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      orderNumber: true,
      status: true,
      paymentMethod: true,
      grandTotalPaise: true,
      createdAt: true,
      items: {
        select: { id: true, productNameSnapshot: true, sizeSnapshot: true, quantity: true },
      },
    },
  });

  return (
    <div className="space-y-4">
      <h2 className="font-serif text-2xl">Order History</h2>
      {orders.length === 0 ? (
        <div className="border border-mira-border bg-white p-8 text-center text-xs text-mira-ink-secondary">
          No orders yet.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((ord) => (
            <Link
              key={ord.id}
              href={`/account/orders/${ord.id}`}
              className="block border border-mira-border bg-white p-5 hover:border-mira-ink-primary transition-colors"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-mira-border pb-3">
                <div>
                  <span className="text-sm font-semibold">{ord.orderNumber}</span>
                  <span className="ml-3 text-xs text-mira-ink-muted">
                    Placed {ord.createdAt.toLocaleDateString("en-IN")} · {ord.paymentMethod}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant={ord.status === "DELIVERED" ? "success" : "secondary"}>
                    {ord.status}
                  </Badge>
                  <span className="text-sm font-semibold tabular-nums">
                    {formatPaiseToINR(ord.grandTotalPaise)}
                  </span>
                </div>
              </div>
              <div className="mt-3 text-xs text-mira-ink-secondary">
                {ord.items.map((i) => `${i.productNameSnapshot} (${i.sizeSnapshot}) × ${i.quantity}`).join(" · ")}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
