import Link from "next/link";
import { prisma } from "@/lib/db/prisma";
import { requirePageUser } from "@/lib/auth/rbac";
import { formatPaiseToINR } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export default async function AccountDashboardPage() {
  const user = await requirePageUser();

  const [ordersCount, addressesCount, wishlistCount, recentOrders] =
    await Promise.all([
      prisma.order.count({ where: { userId: user.id } }),
      prisma.address.count({ where: { userId: user.id } }),
      prisma.wishlistItem.count({ where: { userId: user.id } }),
      prisma.order.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: 3,
        select: {
          id: true,
          orderNumber: true,
          status: true,
          grandTotalPaise: true,
          createdAt: true,
        },
      }),
    ]);

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="border border-mira-border bg-white p-5">
          <p className="text-[11px] uppercase tracking-widest text-mira-ink-muted">
            Orders Placed
          </p>
          <p className="mt-2 font-serif text-3xl tabular-nums">{ordersCount}</p>
        </div>
        <div className="border border-mira-border bg-white p-5">
          <p className="text-[11px] uppercase tracking-widest text-mira-ink-muted">
            Saved Addresses
          </p>
          <p className="mt-2 font-serif text-3xl tabular-nums">{addressesCount}</p>
        </div>
        <div className="border border-mira-border bg-white p-5">
          <p className="text-[11px] uppercase tracking-widest text-mira-ink-muted">
            Wishlist Pieces
          </p>
          <p className="mt-2 font-serif text-3xl tabular-nums">{wishlistCount}</p>
        </div>
      </div>

      <div className="border border-mira-border bg-white p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-mira-border pb-3">
          <h2 className="text-xs uppercase tracking-widest font-semibold">
            Recent Orders
          </h2>
          <Link href="/account/orders" className="text-xs underline">
            View All
          </Link>
        </div>
        {recentOrders.length === 0 ? (
          <p className="text-xs text-mira-ink-secondary py-4">
            You haven&apos;t placed an order yet.{" "}
            <Link href="/new-in" className="underline text-mira-ink-primary">
              Browse New Arrivals
            </Link>
          </p>
        ) : (
          <div className="divide-y divide-mira-border">
            {recentOrders.map((ord) => (
              <Link
                key={ord.id}
                href={`/account/orders/${ord.id}`}
                className="flex items-center justify-between py-3.5 text-xs hover:bg-mira-canvas/50 px-2"
              >
                <div>
                  <span className="font-semibold text-mira-ink-primary">
                    {ord.orderNumber}
                  </span>
                  <span className="ml-3 text-mira-ink-muted">
                    {ord.createdAt.toLocaleDateString("en-IN")}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant="outline">{ord.status}</Badge>
                  <span className="font-semibold tabular-nums">
                    {formatPaiseToINR(ord.grandTotalPaise)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
