"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { rupeesToPaiseNumber } from "@/lib/money";

interface VariantOpt {
  id: string;
  skuCode: string;
  colour: string;
  product: { name: string };
  size: { label: string };
}

export default function NewProductionBatchPage() {
  const router = useRouter();
  const [variants, setVariants] = useState<VariantOpt[]>([]);
  const [batchNumber, setBatchNumber] = useState("");
  const [productVariantId, setProductVariantId] = useState("");
  const [plannedQty, setPlannedQty] = useState(50);
  const [supervisorName, setSupervisorName] = useState("Rajesh Verma");
  const [materialRupees, setMaterialRupees] = useState("18000");
  const [labourRupees, setLabourRupees] = useState("9500");
  const [overheadRupees, setOverheadRupees] = useState("3500");
  const [isEstimate, setIsEstimate] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/production/batches")
      .then((r) => r.json())
      .then((json) => {
        if (json.success) {
          setVariants(json.data.variants);
          if (json.data.variants[0]) {
            setProductVariantId(json.data.variants[0].id);
          }
        }
      });
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/admin/production/batches", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...(batchNumber.trim() ? { batchNumber: batchNumber.trim() } : {}),
        productVariantId,
        plannedQty: Number(plannedQty),
        supervisorName,
        materialCostPaise: rupeesToPaiseNumber(materialRupees || "0"),
        labourCostPaise: rupeesToPaiseNumber(labourRupees || "0"),
        overheadCostPaise: rupeesToPaiseNumber(overheadRupees || "0"),
        isCostEstimate: isEstimate,
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      setError(json.error?.message || "Failed to create batch.");
      return;
    }
    router.push("/admin/production");
  }

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="font-serif text-3xl">Open New Production Batch</h1>
      {error && (
        <div className="border border-red-200 bg-red-50 p-3 text-xs text-mira-danger">
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="border border-mira-border bg-white p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-[11px] uppercase tracking-widest mb-1">
              Batch Number (Optional)
            </label>
            <input
              type="text"
              value={batchNumber}
              onChange={(e) => setBatchNumber(e.target.value)}
              placeholder="Auto (or e.g. MB-26-041)"
              className="w-full border border-mira-border px-3 py-2 text-sm uppercase"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] uppercase tracking-widest mb-1">
              Target SKU *
            </label>
            <select
              value={productVariantId}
              onChange={(e) => setProductVariantId(e.target.value)}
              className="w-full border border-mira-border px-3 py-2 text-sm"
            >
              {variants.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.skuCode} — {v.product.name} ({v.colour} / {v.size.label})
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] uppercase tracking-widest mb-1">
              Planned Quantity
            </label>
            <input
              type="number"
              required
              min={1}
              value={plannedQty}
              onChange={(e) => setPlannedQty(Number(e.target.value))}
              className="w-full border border-mira-border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-widest mb-1">
              Production Supervisor
            </label>
            <input
              type="text"
              value={supervisorName}
              onChange={(e) => setSupervisorName(e.target.value)}
              className="w-full border border-mira-border px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="border-t border-mira-border pt-4 space-y-3">
          <p className="text-xs uppercase tracking-widest font-semibold">
            Manual Batch Cost Ledger (Admin Only)
          </p>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] text-mira-ink-secondary mb-1">Material (₹)</label>
              <input type="number" value={materialRupees} onChange={(e) => setMaterialRupees(e.target.value)} className="w-full border border-mira-border px-2.5 py-1.5 text-xs" />
            </div>
            <div>
              <label className="block text-[11px] text-mira-ink-secondary mb-1">Direct Labour (₹)</label>
              <input type="number" value={labourRupees} onChange={(e) => setLabourRupees(e.target.value)} className="w-full border border-mira-border px-2.5 py-1.5 text-xs" />
            </div>
            <div>
              <label className="block text-[11px] text-mira-ink-secondary mb-1">Overhead (₹)</label>
              <input type="number" value={overheadRupees} onChange={(e) => setOverheadRupees(e.target.value)} className="w-full border border-mira-border px-2.5 py-1.5 text-xs" />
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-xs">
            <input type="checkbox" checked={isEstimate} onChange={(e) => setIsEstimate(e.target.checked)} />
            Mark costs as estimated (uncheck once actual supplier/payroll bills reconciled)
          </label>
        </div>

        <Button type="submit">Create Production Batch</Button>
      </form>
    </div>
  );
}
