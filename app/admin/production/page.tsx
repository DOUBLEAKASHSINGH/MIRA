"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface BatchRow {
  id: string;
  batchNumber: string;
  plannedQty: number;
  actualQty: number;
  supervisorName: string | null;
  status: string;
  product: { name: string };
  productVariant: { skuCode: string; colour: string; size: { label: string } };
  patternVersion: { versionLabel: string };
}

const STAGES = ["PLANNED", "CUTTING", "STITCHING", "FINISHING", "QC_PENDING"];

export default function AdminProductionPage() {
  const [batches, setBatches] = useState<BatchRow[]>([]);

  async function load() {
    const res = await fetch("/api/admin/production/batches");
    const json = await res.json();
    if (json.success) setBatches(json.data.batches);
  }

  useEffect(() => {
    load();
  }, []);

  async function advanceStatus(id: string, status: string) {
    await fetch(`/api/admin/production/batches/${id}/status`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-mira-border pb-4">
        <div>
          <h1 className="font-serif text-3xl">Own-Facility Production Batches</h1>
          <p className="text-xs text-mira-ink-secondary">
            Track Cutting → Stitching → Finishing → QC Pending. Garments enter sellable stock only after QC acceptance.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/qc">
            <Button variant="outline" size="sm">Open QC Gate</Button>
          </Link>
          <Link href="/admin/production/new">
            <Button size="sm" className="gap-1.5">
              <Plus className="h-3.5 w-3.5" /> New Batch
            </Button>
          </Link>
        </div>
      </div>

      <div className="border border-mira-border bg-white overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-mira-surface border-b border-mira-border uppercase text-[11px]">
            <tr>
              <th className="p-3">Batch #</th>
              <th className="p-3">Garment / SKU</th>
              <th className="p-3">Pattern</th>
              <th className="p-3">Planned / QC Accepted</th>
              <th className="p-3">Supervisor</th>
              <th className="p-3">Stage</th>
              <th className="p-3">Advance Stage</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-mira-border">
            {batches.map((b) => (
              <tr key={b.id}>
                <td className="p-3 font-semibold">{b.batchNumber}</td>
                <td className="p-3">
                  <p className="font-medium">{b.product.name}</p>
                  <p className="text-mira-ink-muted">
                    {b.productVariant.skuCode} ({b.productVariant.colour} / {b.productVariant.size.label})
                  </p>
                </td>
                <td className="p-3">{b.patternVersion.versionLabel}</td>
                <td className="p-3 tabular-nums">
                  {b.plannedQty} / <strong>{b.actualQty}</strong>
                </td>
                <td className="p-3">{b.supervisorName || "—"}</td>
                <td className="p-3">
                  <Badge variant={b.status === "COMPLETED" ? "success" : "secondary"}>
                    {b.status}
                  </Badge>
                </td>
                <td className="p-3">
                  {b.status !== "COMPLETED" && b.status !== "CANCELLED" ? (
                    <select
                      value={b.status}
                      onChange={(e) => advanceStatus(b.id, e.target.value)}
                      className="border border-mira-border px-2 py-1 text-xs"
                    >
                      {STAGES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className="text-mira-success">QC Finalized</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
