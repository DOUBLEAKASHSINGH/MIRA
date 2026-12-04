"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

interface InvRow {
  id: string;
  productVariantId: string;
  onHandQty: number;
  reservedQty: number;
  heldQty: number;
  productVariant: {
    skuCode: string;
    colour: string;
    size: { label: string };
    product: { name: string };
  };
}

interface MovementRow {
  id: string;
  deltaQty: number;
  movementType: string;
  note: string | null;
  createdAt: string;
  productVariant: { skuCode: string };
}

export default function AdminInventoryPage() {
  const [inventories, setInventories] = useState<InvRow[]>([]);
  const [movements, setMovements] = useState<MovementRow[]>([]);
  const [variantId, setVariantId] = useState("");
  const [deltaQty, setDeltaQty] = useState(1);
  const [movementType, setMovementType] = useState<"CORRECTION" | "DAMAGE" | "QUALITY_HOLD">("CORRECTION");
  const [note, setNote] = useState("");

  async function load() {
    const res = await fetch("/api/admin/inventory");
    const json = await res.json();
    if (json.success) {
      setInventories(json.data.inventories);
      setMovements(json.data.movements);
      if (json.data.inventories[0] && !variantId) {
        setVariantId(json.data.inventories[0].productVariantId);
      }
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleAdjust(e: React.FormEvent) {
    e.preventDefault();
    if (!variantId || !note.trim()) return;
    await fetch("/api/admin/inventory", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productVariantId: variantId,
        deltaQty: Number(deltaQty),
        movementType,
        note,
      }),
    });
    setNote("");
    load();
  }

  return (
    <div className="space-y-8">
      <div className="border-b border-mira-border pb-4">
        <h1 className="font-serif text-3xl">Finished-Goods SKU Inventory Ledger</h1>
        <p className="text-xs text-mira-ink-secondary">
          Formula: Sellable Available = On Hand - Reserved - Held. All changes create immutable audit movements.
        </p>
      </div>

      {/* Manual Adjustment */}
      <form onSubmit={handleAdjust} className="border border-mira-border bg-white p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
        <select value={variantId} onChange={(e) => setVariantId(e.target.value)} className="sm:col-span-2 border border-mira-border px-2.5 py-2 text-xs">
          {inventories.map((inv) => (
            <option key={inv.id} value={inv.productVariantId}>
              {inv.productVariant.skuCode} — {inv.productVariant.product.name}
            </option>
          ))}
        </select>
        <select value={movementType} onChange={(e) => setMovementType(e.target.value as "CORRECTION" | "DAMAGE" | "QUALITY_HOLD")} className="border border-mira-border px-2.5 py-2 text-xs">
          <option value="CORRECTION">CORRECTION</option>
          <option value="DAMAGE">DAMAGE</option>
          <option value="QUALITY_HOLD">QUALITY_HOLD</option>
        </select>
        <input type="number" value={deltaQty} onChange={(e) => setDeltaQty(Number(e.target.value))} placeholder="Delta (+/-)" className="border border-mira-border px-2.5 py-2 text-xs" />
        <input type="text" required value={note} onChange={(e) => setNote(e.target.value)} placeholder="Audit reason..." className="sm:col-span-4 border border-mira-border px-2.5 py-2 text-xs" />
        <Button type="submit" size="sm">Post Adjustment</Button>
      </form>

      {/* SKU Balances */}
      <div className="border border-mira-border bg-white overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-mira-surface border-b border-mira-border uppercase text-[11px]">
            <tr>
              <th className="p-3">SKU Code</th>
              <th className="p-3">Style / Variant</th>
              <th className="p-3">On Hand</th>
              <th className="p-3">Reserved</th>
              <th className="p-3">Held</th>
              <th className="p-3">Sellable Available</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-mira-border">
            {inventories.map((inv) => {
              const available = Math.max(0, inv.onHandQty - inv.reservedQty - inv.heldQty);
              return (
                <tr key={inv.id}>
                  <td className="p-3 font-medium">{inv.productVariant.skuCode}</td>
                  <td className="p-3">
                    {inv.productVariant.product.name} ({inv.productVariant.colour} / {inv.productVariant.size.label})
                  </td>
                  <td className="p-3 tabular-nums">{inv.onHandQty}</td>
                  <td className="p-3 tabular-nums">{inv.reservedQty}</td>
                  <td className="p-3 tabular-nums">{inv.heldQty}</td>
                  <td className="p-3 tabular-nums font-semibold">{available}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Audit Ledger */}
      <div className="space-y-2">
        <h2 className="text-xs uppercase tracking-widest font-semibold">Recent Stock Movements</h2>
        <div className="border border-mira-border bg-white overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-mira-surface border-b border-mira-border uppercase text-[11px]">
              <tr>
                <th className="p-3">Time</th>
                <th className="p-3">SKU</th>
                <th className="p-3">Type</th>
                <th className="p-3">Delta</th>
                <th className="p-3">Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-mira-border">
              {movements.map((m) => (
                <tr key={m.id}>
                  <td className="p-3 text-mira-ink-muted">{new Date(m.createdAt).toLocaleString("en-IN")}</td>
                  <td className="p-3 font-medium">{m.productVariant.skuCode}</td>
                  <td className="p-3">{m.movementType}</td>
                  <td className={`p-3 tabular-nums font-semibold ${m.deltaQty > 0 ? "text-mira-success" : "text-mira-danger"}`}>
                    {m.deltaQty > 0 ? `+${m.deltaQty}` : m.deltaQty}
                  </td>
                  <td className="p-3 text-mira-ink-secondary">{m.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
