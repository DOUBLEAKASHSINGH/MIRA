"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface SpecPoint {
  measurementKey: string;
  displayLabel: string;
  expectedCm: number;
  toleranceCm: number;
}

interface PendingBatch {
  id: string;
  batchNumber: string;
  plannedQty: number;
  product: { name: string };
  productVariant: { skuCode: string; colour: string; size: { label: string } };
  specPoints: SpecPoint[];
}

interface InspectionRow {
  id: string;
  inspectedQty: number;
  acceptedQty: number;
  rejectedQty: number;
  heldQty: number;
  outcome: string;
  inspectedAt: string;
  notes: string | null;
  productionBatch: {
    batchNumber: string;
    product: { name: string };
    productVariant: { skuCode: string };
  };
  measurementInspections: Array<{
    id: string;
    expectedCm: number;
    actualCm: number;
    toleranceCm: number;
    result: string;
    garmentMeasurement: { displayLabel: string };
  }>;
}

export default function AdminQcPage() {
  const [pendingBatches, setPendingBatches] = useState<PendingBatch[]>([]);
  const [inspections, setInspections] = useState<InspectionRow[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState("");
  const [inspectedQty, setInspectedQty] = useState(50);
  const [acceptedQty, setAcceptedQty] = useState(48);
  const [rejectedQty, setRejectedQty] = useState(2);
  const [heldQty, setHeldQty] = useState(0);
  const [measuredValues, setMeasuredValues] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  function initBatchMeasurements(batch: PendingBatch) {
    setInspectedQty(batch.plannedQty);
    setAcceptedQty(batch.plannedQty);
    setRejectedQty(0);
    setHeldQty(0);
    const defaults: Record<string, string> = {};
    for (const pt of batch.specPoints) {
      defaults[pt.measurementKey] = pt.expectedCm.toFixed(1);
    }
    setMeasuredValues(defaults);
  }

  async function load() {
    const res = await fetch("/api/admin/qc/inspections");
    const json = await res.json();
    if (json.success) {
      const batches = json.data.pendingBatches as PendingBatch[];
      setPendingBatches(batches);
      setInspections(json.data.inspections);
      if (batches[0] && !selectedBatchId) {
        setSelectedBatchId(batches[0].id);
        initBatchMeasurements(batches[0]);
      }
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeBatch = pendingBatches.find((b) => b.id === selectedBatchId);

  async function submitInspection(e: React.FormEvent) {
    e.preventDefault();
    if (!activeBatch) return;
    setFeedback(null);

    const measurementChecks =
      activeBatch.specPoints.length > 0
        ? activeBatch.specPoints.map((pt) => ({
            measurementKey: pt.measurementKey,
            expectedCm: pt.expectedCm,
            actualCm: Number(measuredValues[pt.measurementKey] || pt.expectedCm),
            toleranceCm: pt.toleranceCm,
          }))
        : [];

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
        measurementChecks,
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      setFeedback(json.error?.message || "Inspection failed.");
      return;
    }
    setFeedback(
      `QC inspection recorded (${acceptedQty} accepted -> posted to FinishedGoodsInventory; ${rejectedQty} rejected excluded).`
    );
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
        <form onSubmit={submitInspection} className="border border-mira-border bg-white p-6 space-y-5">
          <h2 className="text-xs uppercase tracking-widest font-semibold">
            Submit Final Batch Inspection
          </h2>
          <select
            value={selectedBatchId}
            onChange={(e) => {
              const nextId = e.target.value;
              setSelectedBatchId(nextId);
              const found = pendingBatches.find((b) => b.id === nextId);
              if (found) initBatchMeasurements(found);
            }}
            className="w-full border border-mira-border px-3 py-2 text-sm"
          >
            {pendingBatches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.batchNumber} — {b.product.name} ({b.productVariant.skuCode} · {b.productVariant.colour}/{b.productVariant.size.label}) · Planned {b.plannedQty}
              </option>
            ))}
          </select>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] mb-1">Inspected Qty</label>
              <input
                type="number"
                value={inspectedQty}
                onChange={(e) => setInspectedQty(Number(e.target.value))}
                className="w-full border border-mira-border px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] mb-1 text-mira-success">
                Accepted (Sellable)
              </label>
              <input
                type="number"
                value={acceptedQty}
                onChange={(e) => setAcceptedQty(Number(e.target.value))}
                className="w-full border border-mira-border px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] mb-1 text-mira-danger">Rejected</label>
              <input
                type="number"
                value={rejectedQty}
                onChange={(e) => setRejectedQty(Number(e.target.value))}
                className="w-full border border-mira-border px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] mb-1 text-mira-warning">Held / Rework</label>
              <input
                type="number"
                value={heldQty}
                onChange={(e) => setHeldQty(Number(e.target.value))}
                className="w-full border border-mira-border px-2.5 py-1.5 text-xs"
              />
            </div>
          </div>

          {activeBatch && activeBatch.specPoints.length > 0 && (
            <div className="bg-mira-canvas border border-mira-border p-4 space-y-3">
              <p className="text-[11px] uppercase tracking-widest font-semibold">
                Physical Finished-Garment Measurement Check (Size {activeBatch.productVariant.size.label})
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {activeBatch.specPoints.map((pt) => {
                  const actual = Number(measuredValues[pt.measurementKey] ?? pt.expectedCm);
                  const withinTol = Math.abs(actual - pt.expectedCm) <= pt.toleranceCm;
                  return (
                    <div key={pt.measurementKey} className="bg-white border border-mira-border p-3 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-medium">{pt.displayLabel}</span>
                        <span className={withinTol ? "text-mira-success font-semibold" : "text-mira-danger font-semibold"}>
                          {withinTol ? "PASS" : "OUT OF TOL"}
                        </span>
                      </div>
                      <p className="text-[10px] text-mira-ink-muted">
                        Spec: {pt.expectedCm.toFixed(1)} cm (±{pt.toleranceCm} cm)
                      </p>
                      <input
                        type="number"
                        step="0.1"
                        value={measuredValues[pt.measurementKey] ?? String(pt.expectedCm)}
                        onChange={(e) =>
                          setMeasuredValues((prev) => ({
                            ...prev,
                            [pt.measurementKey]: e.target.value,
                          }))
                        }
                        className="w-full border border-mira-border px-2 py-1 text-xs tabular-nums"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Inspector notes (e.g. 2 units rejected for seam defect)"
            className="w-full border border-mira-border px-3 py-2 text-xs"
          />

          <Button type="submit" size="sm">
            Record QC Decision &amp; Post Accepted Stock
          </Button>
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
              <th className="p-3">Measurements</th>
              <th className="p-3">Outcome</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-mira-border">
            {inspections.map((ins) => (
              <tr key={ins.id}>
                <td className="p-3 font-medium">{ins.productionBatch.batchNumber}</td>
                <td className="p-3">{ins.productionBatch.productVariant.skuCode}</td>
                <td className="p-3 tabular-nums">{ins.inspectedQty}</td>
                <td className="p-3 tabular-nums font-semibold text-mira-success">
                  {ins.acceptedQty}
                </td>
                <td className="p-3 tabular-nums">
                  {ins.rejectedQty} / {ins.heldQty}
                </td>
                <td className="p-3 text-[11px] text-mira-ink-secondary">
                  {ins.measurementInspections.length > 0
                    ? ins.measurementInspections
                        .map((m) => `${m.garmentMeasurement.displayLabel}: ${m.actualCm}cm (${m.result})`)
                        .join(" · ")
                    : "Visual QC"}
                </td>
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
