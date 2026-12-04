import { prisma } from "@/lib/db/prisma";
import { requirePageAdmin } from "@/lib/auth/rbac";
import { computeUnitEconomics } from "@/lib/operations/profitability";
import { formatPaiseToINR } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export default async function AdminProfitabilityPage() {
  await requirePageAdmin(["ADMIN"]);

  const ledgers = process.env.DATABASE_URL
    ? await prisma.orderCostLedger.findMany({
        orderBy: { updatedAt: "desc" },
        include: {
          order: { select: { orderNumber: true, status: true, createdAt: true } },
        },
      })
    : [];

  const summaryInput = ledgers.reduce(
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

  const summary = computeUnitEconomics(summaryInput);

  return (
    <div className="space-y-6">
      <div className="border-b border-mira-border pb-4">
        <h1 className="font-serif text-3xl">Unit Economics &amp; Margin Ledger</h1>
        <p className="text-xs text-mira-ink-secondary">
          Admin-only view. Tracks Net Revenue (excl. GST), Manufacturing Cost Snapshots, Logistics, Packaging, Razorpay MDR &amp; Refunds.
        </p>
      </div>

      {/* Aggregate Margin Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="border border-mira-border bg-white p-5">
          <p className="text-[11px] uppercase tracking-widest text-mira-ink-muted">
            Net Revenue (Excl. Tax)
          </p>
          <p className="mt-2 font-serif text-3xl tabular-nums">
            {formatPaiseToINR(summary.netRevenueExclTaxPaise)}
          </p>
        </div>
        <div className="border border-mira-border bg-white p-5">
          <p className="text-[11px] uppercase tracking-widest text-mira-ink-muted">
            Gross Margin
          </p>
          <p className="mt-2 font-serif text-3xl tabular-nums text-mira-success">
            {formatPaiseToINR(summary.grossMarginPaise)}
          </p>
          <p className="text-[11px] text-mira-ink-secondary">{summary.grossMarginPercent}%</p>
        </div>
        <div className="border border-mira-border bg-white p-5">
          <p className="text-[11px] uppercase tracking-widest text-mira-ink-muted">
            Contribution Margin
          </p>
          <p className="mt-2 font-serif text-3xl tabular-nums text-mira-bronze">
            {formatPaiseToINR(summary.contributionMarginPaise)}
          </p>
          <p className="text-[11px] text-mira-ink-secondary">
            {summary.contributionMarginPercent}% net
          </p>
        </div>
        <div className="border border-mira-border bg-white p-5">
          <p className="text-[11px] uppercase tracking-widest text-mira-ink-muted">
            Refunded (Excl. Tax)
          </p>
          <p className="mt-2 font-serif text-3xl tabular-nums text-mira-danger">
            {formatPaiseToINR(summaryInput.refundedAmountPaise)}
          </p>
        </div>
      </div>

      <div className="border border-mira-border bg-white overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-mira-surface border-b border-mira-border uppercase text-[11px]">
            <tr>
              <th className="p-3">Order #</th>
              <th className="p-3">Net Sales (Excl. Tax)</th>
              <th className="p-3">Refunds (Excl. Tax)</th>
              <th className="p-3">Mfg Cost</th>
              <th className="p-3">Gross Margin</th>
              <th className="p-3">Ship + Pack + MDR</th>
              <th className="p-3">Contribution</th>
              <th className="p-3">Basis</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-mira-border">
            {ledgers.map((l) => {
              const econ = computeUnitEconomics(l);
              const opsCost =
                l.shippingCostActualPaise + l.packagingCostPaise + l.gatewayFeePaise;
              return (
                <tr key={l.id}>
                  <td className="p-3 font-medium">{l.order.orderNumber}</td>
                  <td className="p-3 tabular-nums">{formatPaiseToINR(econ.netRevenueExclTaxPaise)}</td>
                  <td className="p-3 tabular-nums text-mira-danger">
                    {l.refundedAmountPaise > 0n ? `-${formatPaiseToINR(l.refundedAmountPaise)}` : "—"}
                  </td>
                  <td className="p-3 tabular-nums">{formatPaiseToINR(l.manufacturingCostSnapshotPaise)}</td>
                  <td className="p-3 tabular-nums text-mira-success font-medium">
                    {formatPaiseToINR(econ.grossMarginPaise)} ({econ.grossMarginPercent}%)
                  </td>
                  <td className="p-3 tabular-nums">{formatPaiseToINR(opsCost)}</td>
                  <td className="p-3 tabular-nums font-semibold">
                    {formatPaiseToINR(econ.contributionMarginPaise)} ({econ.contributionMarginPercent}%)
                  </td>
                  <td className="p-3">
                    <Badge variant={l.isEstimated ? "warning" : "success"}>
                      {l.isEstimated ? "Estimated" : "Actual"}
                    </Badge>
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
