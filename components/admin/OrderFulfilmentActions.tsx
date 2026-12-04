"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Truck, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function OrderFulfilmentActions({
  orderId,
  hasShipment,
  labelUrl,
  awbCode,
  initialNotes,
}: {
  orderId: string;
  hasShipment: boolean;
  labelUrl?: string | null;
  awbCode?: string | null;
  initialNotes?: string | null;
}) {
  const router = useRouter();
  const [notes, setNotes] = useState(initialNotes || "");
  const [loadingShip, setLoadingShip] = useState(false);
  const [savingNotes, setSavingNotes] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleCreateShipment() {
    setLoadingShip(true);
    setMessage(null);
    const res = await fetch(`/api/admin/orders/${orderId}/ship`, {
      method: "POST",
    });
    const json = await res.json();
    setLoadingShip(false);
    if (!res.ok || !json.success) {
      setMessage(json.error?.message || "Failed to generate shipment.");
      return;
    }
    setMessage(`AWB ${json.data.shipment.awbCode} generated and stock dispatched!`);
    router.refresh();
  }

  async function handleSaveNotes(e: React.FormEvent) {
    e.preventDefault();
    setSavingNotes(true);
    const res = await fetch(`/api/admin/orders/${orderId}/notes`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ internalNotes: notes }),
    });
    setSavingNotes(false);
    if (res.ok) setMessage("Operational notes saved.");
  }

  return (
    <div className="space-y-4">
      <div className="border border-mira-border bg-white p-5 space-y-3">
        <h3 className="text-xs uppercase tracking-widest font-semibold">
          MIRA Facility Dispatch &amp; Courier AWB
        </h3>
        {hasShipment ? (
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="text-mira-success font-medium">
              Shipment Created · AWB: <code>{awbCode}</code>
            </span>
            {labelUrl && (
              <a href={labelUrl} target="_blank" rel="noreferrer">
                <Button size="sm" variant="outline" className="gap-1.5">
                  <Printer className="h-3.5 w-3.5" /> Print 4×6 Shipping Label
                </Button>
              </a>
            )}
          </div>
        ) : (
          <Button
            type="button"
            size="sm"
            onClick={handleCreateShipment}
            disabled={loadingShip}
            className="gap-1.5"
          >
            <Truck className="h-3.5 w-3.5" />
            {loadingShip ? "Generating AWB..." : "Create Shipment & Generate Label"}
          </Button>
        )}
        {message && <p className="text-xs text-mira-bronze">{message}</p>}
      </div>

      <form onSubmit={handleSaveNotes} className="border border-mira-border bg-white p-5 space-y-3">
        <h3 className="text-xs uppercase tracking-widest font-semibold">
          Internal Operational Notes
        </h3>
        <textarea
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Add internal packing / QC / courier instructions..."
          className="w-full border border-mira-border px-3 py-2 text-xs"
        />
        <Button type="submit" size="sm" variant="outline" disabled={savingNotes}>
          {savingNotes ? "Saving..." : "Save Notes"}
        </Button>
      </form>
    </div>
  );
}
