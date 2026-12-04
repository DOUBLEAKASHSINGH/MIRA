"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface PendingBatch {
  id: string;
  batchNumber: string;
  plannedQty: number;
  product: { name: string };
  productVariant: { skuCode: string; colour: string; size: { label: string } };
}

interface InspectionRow {
  id: string;
  inspectedQty: number;
  acceptedQty: number;
  rejectedQty: number;
  heldQty: number;
  outcome: string;
  inspectedAt: string;
  productionBatch: {
    batchNumber: string;
    product: { name: string };
    productVariant: { skuCode: string };
  };
}

export default function AdminQcPage() {
  const [pendingBatches, setPendingBatches] = useState<PendingBatch[]>([]);
  const [inspections, setInspections] = useState<InspectionRow[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState("");
  const [inspectedQty, setInspectedQty] = useState(20);
  const [acceptedQty, setAcceptedQty] = useState(19);
  const [rejectedQty, setRejectedQty] = useState(1);
  const [heldQty, setHeldQty] = useState(0);
  const [expectedChest, setExpectedChest] = useState("56.0");
  const [actualChest, setActualChest] = useState("56.2");
  const [notes, setNotes] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/admin/qc/inspections");
    const json = await res.json();
    if (json.success) {
      setPendingBatches(json.data.pendingBatches);
      setInspections(json.data.inspections);
      if (json.data.pendingBatches[0] && !selectedBatchId) {
        setSelectedBatchId(json.data.pendingBatches[0].id);
      }
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function submitInspection(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const res = await fetch("/api/admin/qc/inspections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productionBatchId: selectedBatchId,
        inspectedQty: Number(inspectedQty),
        acceptedQty: Number(acceptedQty),
        rejectedQty: Number(rejectedQty),
        heldQty: Number(heldQty),
        notes,
        measurementChecks: [
          {
            measurementKey: "CHEST_CIRCUMFERENCE",
            expectedCm: Number(expectedChest),
            actualCm: Number(actualChest),
            toleranceCm: 0.75,
          },
        ],
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      setFeedback(json.error?.message || "Inspection failed.");
      return;
    }
    setFeedback("QC inspection recorded. Only accepted units entered sellable FinishedGoodsInventory.");
    setSelectedBatchId("");
    load();
  }

  return (
    <div className="space-y-8">
      <div className="border-b border-mira-border pb-4">
        <h1 className="font-serif text-3xl">Quality Control &amp; Measurement Gate</h1>
        <p className="text-xs text-mira-ink-secondary">
          Non-negotiable invariant: production output cannot be sold until inspected and accepted here. Rejected/held units remain blocked.
        </p>
      </div>

      {pendingBatches.length === 0 ? (
        <div className="border border-mira-border bg-white p-6 text-xs text-mira-ink-secondary">
          No batches currently in FINISHING or QC_PENDING stage. Advance a batch in Production Batches first.
        </div>
      ) : (
        <form onSubmit={submitInspection} className="border border-mira-border bg-white p-6 space-y-4">
          <h2 className="text-xs uppercase tracking-widest font-semibold">
            Submit Final Batch Inspection
          </h2>
          <select
            value={selectedBatchId}
            onChange={(e) => setSelectedBatchId(e.target.value)}
            className="w-full border border-mira-border px-3 py-2 text-sm"
          >
            {pendingBatches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.batchNumber} — {b.product.name} ({b.productVariant.skuCode}) · Planned {b.plannedQty}
              </option>
            ))}
          </select>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] mb-1">Inspected Qty</label>
              <input type="number" value={inspectedQty} onChange={(e) => setInspectedQty(Number(e.target.value))} className="w-full border border-mira-border px-2.5 py-1.5 text-xs" />
            </div>
            <div>
              <label className="block text-[11px] mb-1 text-mira-success">Accepted (Sellable)</label>
              <input type="number" value={acceptedQty} onChange={(e) => setAcceptedQty(Number(e.target.value))} className="w-full border border-mira-border px-2.5 py-1.5 text-xs" />
            </div>
            <div>
              <label className="block text-[11px] mb-1 text-mira-danger">Rejected</label>
              <input type="number" value={rejectedQty} onChange={(e) => setRejectedQty(Number(e.target.value))} className="w-full border border-mira-border px-2.5 py-1.5 text-xs" />
            </div>
            <div>
              <label className="block text-[11px] mb-1 text-mira-warning">Held / Rework</label>
              <input type="number" value={heldQty} onChange={(e) => setHeldQty(Number(e.target.value))} className="w-full border border-mira-border px-2.5 py-1.5 text-xs" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-mira-canvas p-4 border border-mira-border">
            <div>
              <label className="block text-[11px] mb-1">Spec Expected Dimension (cm)</label>
              <input type="number" step="0.1" value={expectedChest} onChange={(e) => setExpectedChest(e.target.value)} className="w-full border border-mira-border bg-white px-2.5 py-1.5 text-xs" />
            </div>
            <div>
              <label className="block text-[11px] mb-1">Physical Measured Dimension (cm, ±0.75 tol)</label>
              <input type="number" step="0.1" value={actualChest} onChange={(e) => setActualChest(e.target.value)} className="w-full border border-mira-border bg-white px-2.5 py-1.5 text-xs" />
            </div>
          </div>

          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Inspector notes (stitching, colour fastness, trim check)"
            className="w-full border border-mira-border px-3 py-2 text-xs"
          />

          <Button type="submit" size="sm">Record QC Decision &amp; Post Accepted Stock</Button>
          {feedback && <p className="text-xs text-mira-bronze">{feedback}</p>}
        </form>
      )}

      {/* Inspection History */}
      <div className="border border-mira-border bg-white overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-mira-surface border-b border-mira-border uppercase text-[11px]">
            <tr>
              <th className="p-3">Batch</th>
              <th className="p-3">SKU</th>
              <th className="p-3">Inspected</th>
              <th className="p-3">Accepted</th>
              <th className="p-3">Rejected / Held</th>
              <th className="p-3">Outcome</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-mira-border">
            {inspections.map((ins) => (
              <tr key={ins.id}>
                <td className="p-3 font-medium">{ins.productionBatch.batchNumber}</td>
                <td className="p-3">{ins.productionBatch.productVariant.skuCode}</td>
                <td className="p-3 tabular-nums">{ins.inspectedQty}</td>
                <td className="p-3 tabular-nums font-semibold text-mira-success">{ins.acceptedQty}</td>
                <td className="p-3 tabular-nums">{ins.rejectedQty} / {ins.heldQty}</td>
                <td className="p-3">
                  <Badge variant={ins.outcome === "PASS" ? "success" : "warning"}>
                    {ins.outcome}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
