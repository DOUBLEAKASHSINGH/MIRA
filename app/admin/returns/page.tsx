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
  adminNotes: string | null;
  order: { orderNumber: string; paymentMethod: string; grandTotalPaise: number };
  items: Array<{
    id: string;
    quantity: number;
    orderItem: { productNameSnapshot: string; skuSnapshot: string };
  }>;
  refunds: Array<{
    amountPaise: number;
    status: string;
    gatewayRefundId: string | null;
    creditNotes: Array<{ creditNoteNumber: string }>;
  }>;
  exchangeCases: Array<{
    replacementOrder: { orderNumber: string } | null;
  }>;
}

interface VariantOpt {
  id: string;
  skuCode: string;
  colour: string;
  product: { name: string };
  size: { label: string };
}

export default function AdminReturnsPage() {
  const [returns, setReturns] = useState<ReturnRow[]>([]);
  const [variants, setVariants] = useState<VariantOpt[]>([]);
  const [disposition, setDisposition] = useState<"RESTOCK" | "QUARANTINE" | "SCRAP">("RESTOCK");
  const [condition, setCondition] = useState<"UNWORN" | "DAMAGED" | "STAINED">("UNWORN");
  const [replacementByReturn, setReplacementByReturn] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/admin/returns");
    const json = await res.json();
    if (json.success) {
      setReturns(json.data.returns);
      setVariants(json.data.variants || []);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function processReturn(
    id: string,
    action: "APPROVE_AND_REFUND" | "APPROVE_EXCHANGE" | "REJECT"
  ) {
    setMessage(null);
    const res = await fetch("/api/admin/returns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        returnRequestId: id,
        action,
        condition,
        restockDisposition: disposition,
        replacementVariantId: replacementByReturn[id] || variants[0]?.id,
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      setMessage(json.error?.message || "Could not process return.");
      return;
    }
    setMessage("Return / Exchange processed and inventory & ledger updated.");
    load();
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-mira-border pb-4 flex flex-wrap justify-between gap-4 items-end">
        <div>
          <h1 className="font-serif text-3xl">Returns, Exchanges &amp; GST Credit Notes</h1>
          <p className="text-xs text-mira-ink-secondary">
            Approve returns/exchanges after physical inspection. RESTOCK increments sellable inventory and updates profitability ledgers.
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

      {message && (
        <div className="border border-mira-success/30 bg-mira-success/10 p-3 text-xs text-mira-success">
          {message}
        </div>
      )}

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
                Items:{" "}
                {rr.items
                  .map((i) => `${i.orderItem.productNameSnapshot} (${i.orderItem.skuSnapshot}) × ${i.quantity}`)
                  .join(", ")}
              </p>
              {rr.customerNotes && <p className="italic">Customer note: &ldquo;{rr.customerNotes}&rdquo;</p>}
              {rr.adminNotes && <p className="text-mira-ink-muted">{rr.adminNotes}</p>}

              {rr.refunds.length > 0 && (
                <p className="text-mira-success">
                  Refund processed: {formatPaiseToINR(rr.refunds[0].amountPaise)} · Ref:{" "}
                  <code>{rr.refunds[0].gatewayRefundId}</code>
                  {rr.refunds[0].creditNotes[0] && (
                    <> · Credit Note: <strong>{rr.refunds[0].creditNotes[0].creditNoteNumber}</strong></>
                  )}
                </p>
              )}

              {rr.exchangeCases.length > 0 && rr.exchangeCases[0].replacementOrder && (
                <p className="text-mira-bronze">
                  Exchange Replacement Order Created:{" "}
                  <strong>{rr.exchangeCases[0].replacementOrder.orderNumber}</strong>
                </p>
              )}

              {rr.status === "REQUESTED" && (
                <div className="space-y-2 pt-2">
                  {rr.type === "EXCHANGE" && variants.length > 0 && (
                    <div className="flex items-center gap-2">
                      <span className="text-mira-ink-secondary">Replacement SKU:</span>
                      <select
                        value={replacementByReturn[rr.id] || variants[0].id}
                        onChange={(e) =>
                          setReplacementByReturn((p) => ({ ...p, [rr.id]: e.target.value }))
                        }
                        className="border border-mira-border px-2.5 py-1.5 text-xs"
                      >
                        {variants.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.skuCode} — {v.product.name} ({v.colour}/{v.size.label})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    {rr.type === "EXCHANGE" ? (
                      <Button size="sm" onClick={() => processReturn(rr.id, "APPROVE_EXCHANGE")}>
                        Inspect, Restock &amp; Dispatch Replacement Exchange
                      </Button>
                    ) : (
                      <Button size="sm" onClick={() => processReturn(rr.id, "APPROVE_AND_REFUND")}>
                        Inspect, Restock &amp; Issue Refund + Credit Note
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => processReturn(rr.id, "REJECT")}
                    >
                      Reject
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
