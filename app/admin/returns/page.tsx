"use client";

import { useEffect, useState } from "react";
import { formatPaiseToINR } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface ReturnRow {
  id: string;
  type: string;
  status: string;
  reason: string;
  customerNotes: string | null;
  order: { orderNumber: string; paymentMethod: string; grandTotalPaise: number };
  items: Array<{
    id: string;
    quantity: number;
    orderItem: { productNameSnapshot: string; skuSnapshot: string };
  }>;
  refunds: Array<{ amountPaise: number; status: string }>;
}

export default function AdminReturnsPage() {
  const [returns, setReturns] = useState<ReturnRow[]>([]);
  const [disposition, setDisposition] = useState<"RESTOCK" | "QUARANTINE" | "SCRAP">("RESTOCK");
  const [condition, setCondition] = useState<"UNWORN" | "DAMAGED" | "STAINED">("UNWORN");

  async function load() {
    const res = await fetch("/api/admin/returns");
    const json = await res.json();
    if (json.success) setReturns(json.data.returns);
  }

  useEffect(() => {
    load();
  }, []);

  async function processReturn(id: string, action: "APPROVE_AND_REFUND" | "REJECT") {
    await fetch("/api/admin/returns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        returnRequestId: id,
        action,
        condition,
        restockDisposition: disposition,
      }),
    });
    load();
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-mira-border pb-4 flex flex-wrap justify-between gap-4 items-end">
        <div>
          <h1 className="font-serif text-3xl">Returns, Inspection &amp; GST Credit Notes</h1>
          <p className="text-xs text-mira-ink-secondary">
            Approve returns after physical inspection. Restocking updates FinishedGoodsInventory and triggers a sequential GST Credit Note.
          </p>
        </div>
        <div className="flex gap-2 text-xs">
          <select
            value={condition}
            onChange={(e) => setCondition(e.target.value as "UNWORN" | "DAMAGED" | "STAINED")}
            className="border border-mira-border bg-white px-2.5 py-1.5"
          >
            <option value="UNWORN">Condition: UNWORN</option>
            <option value="DAMAGED">Condition: DAMAGED</option>
            <option value="STAINED">Condition: STAINED</option>
          </select>
          <select
            value={disposition}
            onChange={(e) => setDisposition(e.target.value as "RESTOCK" | "QUARANTINE" | "SCRAP")}
            className="border border-mira-border bg-white px-2.5 py-1.5"
          >
            <option value="RESTOCK">Disposition: RESTOCK</option>
            <option value="QUARANTINE">Disposition: QUARANTINE</option>
            <option value="SCRAP">Disposition: SCRAP</option>
          </select>
        </div>
      </div>

      {returns.length === 0 ? (
        <div className="border border-mira-border bg-white p-8 text-center text-xs text-mira-ink-secondary">
          No customer return or exchange requests right now.
        </div>
      ) : (
        <div className="space-y-4">
          {returns.map((rr) => (
            <div key={rr.id} className="border border-mira-border bg-white p-5 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <div>
                  <strong>Order {rr.order.orderNumber}</strong> · {rr.type} · Reason: {rr.reason}
                </div>
                <Badge>{rr.status}</Badge>
              </div>
              <p className="text-mira-ink-secondary">
                Items: {rr.items.map((i) => `${i.orderItem.productNameSnapshot} (${i.orderItem.skuSnapshot}) × ${i.quantity}`).join(", ")}
              </p>
              {rr.customerNotes && <p className="italic">Customer note: &ldquo;{rr.customerNotes}&rdquo;</p>}
              {rr.refunds.length > 0 && (
                <p className="text-mira-success">
                  Refund processed: {formatPaiseToINR(rr.refunds[0].amountPaise)}
                </p>
              )}
              {rr.status === "REQUESTED" && (
                <div className="flex gap-2 pt-2">
                  <Button size="sm" onClick={() => processReturn(rr.id, "APPROVE_AND_REFUND")}>
                    Inspect, Restock &amp; Issue Refund + Credit Note
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => processReturn(rr.id, "REJECT")}
                  >
                    Reject
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
