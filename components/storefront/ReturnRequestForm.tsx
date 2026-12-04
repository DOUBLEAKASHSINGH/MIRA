"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function ReturnRequestForm({
  orderId,
  items,
}: {
  orderId: string;
  items: Array<{ id: string; label: string; quantity: number }>;
}) {
  const [orderItemId, setOrderItemId] = useState(items[0]?.id || "");
  const [type, setType] = useState<"RETURN" | "EXCHANGE">("RETURN");
  const [reason, setReason] = useState("SIZE_TOO_LARGE");
  const [notes, setNotes] = useState("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setStatusMsg(null);
    const res = await fetch("/api/returns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId,
        orderItemId,
        quantity: 1,
        type,
        reason,
        customerNotes: notes,
      }),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok || !json.success) {
      setStatusMsg(json.error?.message || "Could not submit return request.");
      return;
    }
    setNotes("");
    setStatusMsg("Return / exchange request submitted for MIRA inspection review.");
  }

  return (
    <form onSubmit={handleSubmit} className="border border-mira-border bg-white p-5 space-y-3">
      <h3 className="text-xs uppercase tracking-widest font-semibold">
        Request 7-Day Return or Size Exchange
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <select
          value={orderItemId}
          onChange={(e) => setOrderItemId(e.target.value)}
          className="border border-mira-border px-2.5 py-2 text-xs"
        >
          {items.map((it) => (
            <option key={it.id} value={it.id}>
              {it.label}
            </option>
          ))}
        </select>
        <select
          value={type}
          onChange={(e) => setType(e.target.value as "RETURN" | "EXCHANGE")}
          className="border border-mira-border px-2.5 py-2 text-xs"
        >
          <option value="RETURN">Return for Refund</option>
          <option value="EXCHANGE">Size Exchange</option>
        </select>
        <select
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="border border-mira-border px-2.5 py-2 text-xs"
        >
          <option value="SIZE_TOO_LARGE">Size too large</option>
          <option value="SIZE_TOO_SMALL">Size too small</option>
          <option value="DEFECTIVE_GARMENT">Fabric / Stitching issue</option>
          <option value="CHANGED_MIND">Style did not suit</option>
        </select>
      </div>
      <textarea
        rows={2}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Additional details (e.g. Exchange for size S)"
        className="w-full border border-mira-border px-3 py-2 text-xs"
      />
      <Button type="submit" size="sm" variant="outline" disabled={loading}>
        {loading ? "Submitting..." : "Submit Request"}
      </Button>
      {statusMsg && <p className="text-xs text-mira-bronze">{statusMsg}</p>}
    </form>
  );
}
