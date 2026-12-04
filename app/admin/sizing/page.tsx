import Link from "next/link";
import { Plus } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { cmToInches } from "@/lib/money";
import { FIT_EASE_ORDER, FIT_EASE_PROFILES } from "@/lib/sizing/standards";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default async function AdminSizingPage() {
  const [standards, measurements, charts] = process.env.DATABASE_URL
    ? await Promise.all([
        prisma.sizeStandard.findMany({
          orderBy: { createdAt: "desc" },
          include: {
            sizes: { orderBy: [{ garmentGroup: "asc" }, { sortOrder: "asc" }] },
          },
        }),
        prisma.garmentMeasurement.findMany({
          orderBy: [{ garmentGroup: "asc" }, { sortOrder: "asc" }],
        }),
        prisma.sizeChart.findMany({
          orderBy: { createdAt: "desc" },
          include: {
            sizeStandard: true,
            entries: {
              include: {
                size: true,
                garmentMeasurement: true,
              },
              orderBy: [
                { size: { sortOrder: "asc" } },
                { garmentMeasurement: { sortOrder: "asc" } },
              ],
            },
            _count: { select: { entries: true, productSpecs: true } },
          },
        }),
      ])
    : [[], [], []];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-mira-border pb-4">
        <div>
          <h1 className="font-serif text-3xl">Indian Finished-Garment Sizing</h1>
          <p className="text-xs text-mira-ink-secondary">
            Authoritative flat-laid garment measurements stored in cm with storefront cm/in conversion.
          </p>
        </div>
        <Link href="/admin/sizing/charts/new">
          <Button size="sm" className="gap-1.5">
            <Plus className="h-3.5 w-3.5" /> New Size Chart
          </Button>
        </Link>
      </div>

      {/* Intended Fit Ease Framework */}
      <section className="space-y-3">
        <div>
          <h2 className="font-serif text-xl">Intended Fit &amp; Ease Communication Scale</h2>
          <p className="text-xs text-mira-ink-secondary">
            Every ProductSizeSpecification specifies one of four standardized fit cuts so shoppers know tailored closeness vs intentional drape.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {FIT_EASE_ORDER.map((label) => {
            const p = FIT_EASE_PROFILES[label];
            return (
              <div key={label} className="border border-mira-border bg-white p-3.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] uppercase tracking-widest font-semibold">
                    {p.label}
                  </span>
                  <span className="text-[10px] text-mira-bronze font-medium">
                    {p.easeRangeCm}
                  </span>
                </div>
                <p className="text-xs text-mira-ink-secondary leading-snug">{p.drapeSummary}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Size Standards & Sizes */}
      <section className="space-y-3">
        <div>
          <h2 className="font-serif text-xl">Size Standards &amp; Graded Sizes</h2>
          <p className="text-xs text-mira-ink-secondary">
            Active Indian-market size frameworks and garment-group size ladders.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {standards.length === 0 ? (
            <div className="border border-mira-border bg-white p-5 text-xs text-mira-ink-secondary">
              No size standards found in database.
            </div>
          ) : (
            standards.map((std) => {
              const grouped = std.sizes.reduce<Record<string, string[]>>((acc, s) => {
                if (!acc[s.garmentGroup]) acc[s.garmentGroup] = [];
                acc[s.garmentGroup].push(s.label);
                return acc;
              }, {});
              return (
                <div key={std.id} className="border border-mira-border bg-white p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-sm">{std.name}</p>
                      <p className="text-[11px] text-mira-ink-secondary">Version {std.version}</p>
                    </div>
                    <Badge variant={std.status === "APPROVED" ? "success" : "secondary"}>
                      {std.status}
                    </Badge>
                  </div>
                  <div className="space-y-1.5 text-xs">
                    {Object.entries(grouped).map(([group, labels]) => (
                      <div key={group} className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] uppercase tracking-wider text-mira-ink-secondary min-w-[85px]">
                          {group}
                        </span>
                        {labels.map((lbl) => (
                          <span
                            key={`${group}-${lbl}`}
                            className="border border-mira-border bg-mira-surface px-2 py-0.5 text-[11px]"
                          >
                            {lbl}
                          </span>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Garment Measurement Points */}
      <section className="space-y-3">
        <div>
          <h2 className="font-serif text-xl">Garment Measurement Points (cm)</h2>
          <p className="text-xs text-mira-ink-secondary">
            Flat-garment inspection points separated by category (tops vs trousers vs dresses).
          </p>
        </div>
        <div className="border border-mira-border bg-white overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-mira-surface border-b border-mira-border uppercase text-[11px]">
              <tr>
                <th className="p-3">Group</th>
                <th className="p-3">Measurement Point</th>
                <th className="p-3">Key</th>
                <th className="p-3">Measuring Method</th>
                <th className="p-3">Unit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-mira-border">
              {measurements.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-4 text-center text-mira-ink-secondary">
                    No measurement points configured yet.
                  </td>
                </tr>
              ) : (
                measurements.map((m) => (
                  <tr key={m.id}>
                    <td className="p-3 uppercase text-[11px] text-mira-ink-secondary">
                      {m.garmentGroup}
                    </td>
                    <td className="p-3 font-medium">{m.displayLabel}</td>
                    <td className="p-3 font-mono text-[11px]">{m.key}</td>
                    <td className="p-3 text-mira-ink-secondary">{m.measurementMethod}</td>
                    <td className="p-3">{m.unit}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Size Charts & Expandable Finished-Garment Matrices */}
      <section className="space-y-3">
        <div>
          <h2 className="font-serif text-xl">Approved Size Charts</h2>
          <p className="text-xs text-mira-ink-secondary">
            Expand any chart to inspect finished-garment values in centimetres and inches.
          </p>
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
                <th className="p-3">Preview</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-mira-border">
              {charts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-4 text-center text-mira-ink-secondary">
                    No size charts defined yet.
                  </td>
                </tr>
              ) : (
                charts.map((c) => {
                  const uniqueSizes = Array.from(
                    new Map(c.entries.map((e) => [e.size.id, e.size])).values()
                  );
                  const uniquePoints = Array.from(
                    new Map(
                      c.entries.map((e) => [e.garmentMeasurement.id, e.garmentMeasurement])
                    ).values()
                  );
                  const lookup = new Map(
                    c.entries.map((e) => [
                      `${e.sizeId}:${e.garmentMeasurementId}`,
                      e.finishedValueCm.toString(),
                    ])
                  );

                  return (
                    <tr key={c.id} className="align-top">
                      <td className="p-3 font-medium">
                        <div>{c.name}</div>
                        {c.notes && (
                          <div className="text-[11px] text-mira-ink-secondary mt-0.5">{c.notes}</div>
                        )}
                      </td>
                      <td className="p-3">{c.garmentGroup}</td>
                      <td className="p-3 text-mira-ink-secondary">
                        {c.sizeStandard.name} (v{c.version})
                      </td>
                      <td className="p-3 tabular-nums">{c._count.entries}</td>
                      <td className="p-3 tabular-nums">{c._count.productSpecs}</td>
                      <td className="p-3">
                        <Badge variant="success">{c.status}</Badge>
                      </td>
                      <td className="p-3">
                        {c.entries.length > 0 ? (
                          <details className="text-[11px]">
                            <summary className="cursor-pointer underline text-mira-ink">
                              Inspect Matrix ({uniqueSizes.length} sizes)
                            </summary>
                            <div className="mt-2 overflow-x-auto border border-mira-border">
                              <table className="text-[11px] border-collapse">
                                <thead className="bg-mira-surface border-b border-mira-border">
                                  <tr>
                                    <th className="px-2 py-1 text-left">Size</th>
                                    {uniquePoints.map((pt) => (
                                      <th key={pt.id} className="px-2 py-1 text-left">
                                        {pt.displayLabel}
                                      </th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-mira-border">
                                  {uniqueSizes.map((sz) => (
                                    <tr key={sz.id}>
                                      <td className="px-2 py-1 font-medium">{sz.label}</td>
                                      {uniquePoints.map((pt) => {
                                        const cmVal = lookup.get(`${sz.id}:${pt.id}`);
                                        return (
                                          <td key={pt.id} className="px-2 py-1 tabular-nums">
                                            {cmVal
                                              ? `${cmVal} cm (${cmToInches(cmVal)} in)`
                                              : "—"}
                                          </td>
                                        );
                                      })}
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </details>
                        ) : (
                          <span className="text-mira-ink-secondary">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
