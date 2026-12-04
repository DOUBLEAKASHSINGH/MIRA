import Link from "next/link";
import { prisma } from "@/lib/db/prisma";
import { formatPaiseToINR } from "@/lib/utils";
import { computeUnitEconomics } from "@/lib/operations/profitability";
import { Badge } from "@/components/ui/badge";

export default async function AdminOverviewPage() {
  if (!process.env.DATABASE_URL) {
    return (
      <div className="border border-mira-border bg-white p-8 space-y-2">
        <h1 className="font-serif text-3xl">MIRA Operations Dashboard</h1>
        <p className="text-xs text-mira-ink-secondary">
          Configure <code>DATABASE_URL</code> in <code>.env</code> and run{" "}
          <code>npx prisma db push && npm run db:seed</code> to activate live data.
        </p>
      </div>
    );
  }

  const [
    activeProductCount,
    ordersCount,
    pendingQcCount,
    ledgers,
    lowStockRows,
    recentBatches,
  ] = await Promise.all([
    prisma.product.count({ where: { status: "ACTIVE" } }),
    prisma.order.count(),
    prisma.productionBatch.count({ where: { status: { in: ["FINISHING", "QC_PENDING"] } } }),
    prisma.orderCostLedger.findMany(),
    prisma.finishedGoodsInventory.findMany({
      include: {
        productVariant: {
          include: {
            product: { select: { name: true } },
            size: { select: { label: true } },
          },
        },
      },
      take: 50,
    }),
    prisma.productionBatch.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      include: {
        product: { select: { name: true } },
        productVariant: { select: { skuCode: true, colour: true, size: { select: { label: true } } } },
      },
    }),
  ]);

  const agg = ledgers.reduce(
    (acc, l) => ({
      grossSalesExclTaxPaise: acc.grossSalesExclTaxPaise + l.grossSalesExclTaxPaise,
      discountsPaise: acc.discountsPaise + l.discountsPaise,
      manufacturingCostSnapshotPaise:
        acc.manufacturingCostSnapshotPaise + l.manufacturingCostSnapshotPaise,
      shippingCostActualPaise: acc.shippingCostActualPaise + l.shippingCostActualPaise,
      packagingCostPaise: acc.packagingCostPaise + l.packagingCostPaise,
      gatewayFeePaise: acc.gatewayFeePaise + l.gatewayFeePaise,
      refundedAmountPaise: acc.refundedAmountPaise + l.refundedAmountPaise,
    }),
    {
      grossSalesExclTaxPaise: 0n,
      discountsPaise: 0n,
      manufacturingCostSnapshotPaise: 0n,
      shippingCostActualPaise: 0n,
      packagingCostPaise: 0n,
      gatewayFeePaise: 0n,
      refundedAmountPaise: 0n,
    }
  );
  const economics = computeUnitEconomics(agg);

  const lowStock = lowStockRows
    .map((r) => ({
      ...r,
      available: Math.max(0, r.onHandQty - r.reservedQty - r.heldQty),
    }))
    .filter((r) => r.available <= 5)
    .slice(0, 6);

  return (
    <div className="space-y-8">
      <div className="border-b border-mira-border pb-4">
        <h1 className="font-serif text-3xl">Operations &amp; Unit Economics Overview</h1>
        <p className="text-xs text-mira-ink-secondary">
          Strictly admin-protected metrics. Manufacturing costs &amp; margins are never exposed to storefront APIs.
        </p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="border border-mira-border bg-white p-5">
          <p className="text-[11px] uppercase tracking-widest text-mira-ink-muted">
            Net Revenue (Excl. GST)
          </p>
          <p className="mt-2 font-serif text-3xl tabular-nums">
            {formatPaiseToINR(economics.netRevenueExclTaxPaise)}
          </p>
          <p className="mt-1 text-[11px] text-mira-ink-secondary">
            Across {ordersCount} total orders
          </p>
        </div>

        <div className="border border-mira-border bg-white p-5">
          <p className="text-[11px] uppercase tracking-widest text-mira-ink-muted">
            Gross Margin
          </p>
          <p className="mt-2 font-serif text-3xl tabular-nums">
            {formatPaiseToINR(economics.grossMarginPaise)}
          </p>
          <p className="mt-1 text-[11px] text-mira-success">
            {economics.grossMarginPercent}% post-manufacturing
          </p>
        </div>

        <div className="border border-mira-border bg-white p-5">
          <p className="text-[11px] uppercase tracking-widest text-mira-ink-muted">
            Est. Contribution Margin
          </p>
          <p className="mt-2 font-serif text-3xl tabular-nums">
            {formatPaiseToINR(economics.contributionMarginPaise)}
          </p>
          <p className="mt-1 text-[11px] text-mira-bronze">
            {economics.contributionMarginPercent}% net of logistics &amp; MDR
          </p>
        </div>

        <div className="border border-mira-border bg-white p-5">
          <p className="text-[11px] uppercase tracking-widest text-mira-ink-muted">
            Active Catalogue &amp; QC Queue
          </p>
          <p className="mt-2 font-serif text-3xl tabular-nums">{activeProductCount}</p>
          <p className="mt-1 text-[11px] text-mira-warning">
            {pendingQcCount} batch(es) awaiting QC
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Own-Facility Production Batches */}
        <div className="border border-mira-border bg-white p-5 space-y-3">
          <div className="flex justify-between items-center border-b border-mira-border pb-2">
            <h2 className="text-xs uppercase tracking-widest font-semibold">
              Recent Production Batches
            </h2>
            <Link href="/admin/production" className="text-xs underline">
              Manage All
            </Link>
          </div>
          <div className="divide-y divide-mira-border text-xs">
            {recentBatches.map((b) => (
              <div key={b.id} className="py-2.5 flex justify-between items-center">
                <div>
                  <p className="font-medium">{b.batchNumber} · {b.product.name}</p>
                  <p className="text-mira-ink-muted">
                    {b.productVariant.skuCode} · Planned {b.plannedQty} / Accepted {b.actualQty}
                  </p>
                </div>
                <Badge variant="outline">{b.status}</Badge>
              </div>
            ))}
          </div>
        </div>

        {/* Low Stock Alert */}
        <div className="border border-mira-border bg-white p-5 space-y-3">
          <div className="flex justify-between items-center border-b border-mira-border pb-2">
            <h2 className="text-xs uppercase tracking-widest font-semibold">
              Low Sellable SKU Stock Alerts
            </h2>
            <Link href="/admin/inventory" className="text-xs underline">
              Inventory Ledger
            </Link>
          </div>
          {lowStock.length === 0 ? (
            <p className="text-xs text-mira-ink-secondary py-4">
              All SKUs currently have healthy stock levels (&gt; 5 units).
            </p>
          ) : (
            <div className="divide-y divide-mira-border text-xs">
              {lowStock.map((item) => (
                <div key={item.id} className="py-2.5 flex justify-between items-center">
                  <div>
                    <p className="font-medium">{item.productVariant.skuCode}</p>
                    <p className="text-mira-ink-muted">
                      {item.productVariant.product.name} ({item.productVariant.colour} / {item.productVariant.size.label})
                    </p>
                  </div>
                  <Badge variant={item.available === 0 ? "destructive" : "warning"}>
                    {item.available} left
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
