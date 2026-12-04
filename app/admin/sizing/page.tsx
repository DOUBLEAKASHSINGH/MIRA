import Link from "next/link";
import { Plus } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default async function AdminSizingPage() {
  const charts = process.env.DATABASE_URL
    ? await prisma.sizeChart.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          sizeStandard: true,
          _count: { select: { entries: true, productSpecs: true } },
        },
      })
    : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-mira-border pb-4">
        <div>
          <h1 className="font-serif text-3xl">Indian Finished-Garment Sizing</h1>
          <p className="text-xs text-mira-ink-secondary">
            Authoritative flat-laid garment measurements stored in cm with storefront cm/in toggle.
          </p>
        </div>
        <Link href="/admin/sizing/charts/new">
          <Button size="sm" className="gap-1.5">
            <Plus className="h-3.5 w-3.5" /> New Size Chart
          </Button>
        </Link>
      </div>

      <div className="border border-mira-border bg-white overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-mira-surface border-b border-mira-border uppercase text-[11px]">
            <tr>
              <th className="p-3">Chart Name</th>
              <th className="p-3">Garment Group</th>
              <th className="p-3">Standard</th>
              <th className="p-3">Entries</th>
              <th className="p-3">Linked Styles</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-mira-border">
            {charts.map((c) => (
              <tr key={c.id}>
                <td className="p-3 font-medium">{c.name}</td>
                <td className="p-3">{c.garmentGroup}</td>
                <td className="p-3 text-mira-ink-secondary">{c.sizeStandard.name}</td>
                <td className="p-3 tabular-nums">{c._count.entries}</td>
                <td className="p-3 tabular-nums">{c._count.productSpecs}</td>
                <td className="p-3">
                  <Badge variant="success">{c.status}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
