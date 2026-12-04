"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PackageCheck, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface TrackingOrderData {
  orderNumber: string;
  status: string;
  createdAt: string;
  fulfilmentGroups: Array<{
    id: string;
    status: string;
    shipments: Array<{
      awbCode: string;
      courierName: string;
      status: string;
      events: Array<{
        id: string;
        status: string;
        location: string | null;
        description: string;
        timestamp: string;
      }>;
    }>;
  }>;
}

function TrackOrderInner() {
  const searchParams = useSearchParams();
  const initialOrder = searchParams.get("order") || "";
  const [orderInput, setOrderInput] = useState(initialOrder);
  const [trackingData, setTrackingData] = useState<TrackingOrderData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function lookupOrder(orderNumber: string) {
    if (!orderNumber.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/orders/${encodeURIComponent(orderNumber.trim())}/tracking`
      );
      const json = await res.json();
      if (!res.ok || !json.success) {
        setTrackingData(null);
        setError(json.error?.message || "Order not found.");
      } else {
        setTrackingData(json.data.order);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (initialOrder) {
      lookupOrder(initialOrder);
    }
  }, [initialOrder]);

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-8 py-14 space-y-8">
      <div className="border-b border-mira-border pb-4">
        <span className="text-[11px] uppercase tracking-[0.16em] text-mira-bronze">
          MIRA Dispatch Tracking
        </span>
        <h1 className="mt-1 font-serif text-4xl">Track Your Parcel</h1>
        <p className="mt-1 text-xs text-mira-ink-secondary">
          Enter your MIRA Order Number (e.g. MR-2612-XXXXXX) to view live courier milestones.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          lookupOrder(orderInput);
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          required
          value={orderInput}
          onChange={(e) => setOrderInput(e.target.value)}
          placeholder="Order Number (e.g. MR-2612-A1B2C3)"
          className="flex-1 border border-mira-border bg-white px-3.5 py-2.5 text-sm uppercase"
        />
        <Button type="submit" disabled={loading}>
          {loading ? "Checking..." : "Track"}
        </Button>
      </form>

      {error && (
        <div className="border border-red-200 bg-red-50 p-4 text-xs text-mira-danger">
          {error}
        </div>
      )}

      {trackingData && (
        <div className="border border-mira-border bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-mira-border pb-4">
            <div className="flex items-center gap-2">
              <PackageCheck className="h-5 w-5 text-mira-bronze" />
              <span className="font-semibold text-sm">{trackingData.orderNumber}</span>
            </div>
            <Badge>{trackingData.status}</Badge>
          </div>

          {trackingData.fulfilmentGroups.every((fg) => fg.shipments.length === 0) ? (
            <p className="text-xs text-mira-ink-secondary">
              Your garments are currently being packed &amp; quality-checked at our New Delhi facility. Courier AWB tracking will update as soon as dispatched.
            </p>
          ) : (
            trackingData.fulfilmentGroups.map((fg) =>
              fg.shipments.map((s) => (
                <div key={s.awbCode} className="space-y-3 text-xs">
                  <div className="flex items-center justify-between bg-mira-canvas border border-mira-border p-3">
                    <div className="flex items-center gap-2">
                      <Truck className="h-4 w-4 text-mira-bronze" />
                      <span>
                        <strong>{s.courierName}</strong> · AWB: <code>{s.awbCode}</code>
                      </span>
                    </div>
                    <Badge variant="outline">{s.status}</Badge>
                  </div>
                  <div className="space-y-3 pl-2">
                    {s.events.map((ev) => (
                      <div key={ev.id} className="border-l-2 border-mira-bronze pl-3">
                        <p className="font-semibold text-mira-ink-primary">{ev.status}</p>
                        <p className="text-mira-ink-secondary">{ev.description}</p>
                        <p className="text-[11px] text-mira-ink-muted">
                          {new Date(ev.timestamp).toLocaleString("en-IN")}
                          {ev.location ? ` · ${ev.location}` : ""}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )
          )}
        </div>
      )}
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<div className="p-10 text-xs">Loading tracker...</div>}>
      <TrackOrderInner />
    </Suspense>
  );
}
