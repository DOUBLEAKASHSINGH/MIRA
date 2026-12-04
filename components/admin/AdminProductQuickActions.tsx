"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function AdminProductQuickActions({
  productId,
  initialPriceRupees,
  status,
}: {
  productId: string;
  initialPriceRupees: number;
  status: string;
}) {
  const router = useRouter();
  const [price, setPrice] = useState(
    initialPriceRupees > 0 ? String(initialPriceRupees) : ""
  );
  const [stockDelta, setStockDelta] = useState("");
  const [busy, setBusy] = useState(false);

  async function saveQuick() {
    setBusy(true);
    await fetch("/api/admin/products/quick", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productId,
        ...(price ? { sellingPriceRupees: Number(price) } : {}),
        ...(stockDelta ? { stockDelta: Number(stockDelta) } : {}),
      }),
    });
    setStockDelta("");
    setBusy(false);
    router.refresh();
  }

  async function togglePublish() {
    setBusy(true);
    const endpoint =
      status === "ACTIVE"
        ? `/api/admin/products/${productId}/archive`
        : `/api/admin/products/${productId}/publish`;
    await fetch(endpoint, { method: "POST" });
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <input
        type="number"
        value={price}
        onChange={(e) => setPrice(e.target.value)}
        placeholder="₹"
        title="Quick edit selling price (₹)"
        className="w-16 border border-mira-border px-1.5 py-1 text-[11px] tabular-nums"
      />
      <input
        type="number"
        value={stockDelta}
        onChange={(e) => setStockDelta(e.target.value)}
        placeholder="+/-"
        title="Quick stock adjustment on primary SKU"
        className="w-12 border border-mira-border px-1.5 py-1 text-[11px] tabular-nums"
      />
      <button
        type="button"
        disabled={busy}
        onClick={saveQuick}
        className="border border-mira-ink-primary px-2 py-1 text-[10px] uppercase tracking-wider hover:bg-mira-surface"
      >
        Save
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={togglePublish}
        className="text-[10px] uppercase tracking-wider underline text-mira-bronze ml-1"
      >
        {status === "ACTIVE" ? "Archive" : "Publish"}
      </button>
    </div>
  );
}
