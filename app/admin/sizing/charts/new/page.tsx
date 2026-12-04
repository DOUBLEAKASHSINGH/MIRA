"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { cmToInches } from "@/lib/money";
import {
  GARMENT_SIZE_LADDERS,
  getMeasurementPointsForGroup,
  type SizingGarmentGroup,
} from "@/lib/sizing/standards";

export default function NewSizeChartPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [group, setGroup] = useState<SizingGarmentGroup>("SHIRTS");
  const [notes, setNotes] = useState("");
  const [grid, setGrid] = useState<Record<string, Record<string, string>>>({});
  const [error, setError] = useState<string | null>(null);

  const sizes = GARMENT_SIZE_LADDERS[group];
  const points = getMeasurementPointsForGroup(group);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const measurements = sizes.map((sz) => ({
      sizeLabel: sz,
      entries: points
        .map((pt) => ({
          measurementKey: pt.key,
          finishedValueCm: Number(grid[sz]?.[pt.key] || 0),
        }))
        .filter((e) => e.finishedValueCm > 0),
    }));

    const res = await fetch("/api/admin/sizing/charts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        garmentGroup: group,
        notes,
        measurements,
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      setError(json.error?.message || "Failed to save size chart.");
      return;
    }
    router.push("/admin/sizing");
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="font-serif text-3xl">Create Custom Finished-Garment Size Chart</h1>
        <p className="text-xs text-mira-ink-secondary mt-1">
          Enter flat-laid finished garment measurements in centimetres (cm). Storefront automatically renders the CM / IN toggle.
        </p>
      </div>

      {error && (
        <div className="border border-red-200 bg-red-50 p-3 text-xs text-mira-danger">
          {error}
        </div>
      )}

      <form onSubmit={handleSave} className="border border-mira-border bg-white p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] uppercase tracking-widest mb-1">
              Chart Title *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Women's Oversized Linen Tunic v1"
              className="w-full border border-mira-border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-widest mb-1">
              Garment Group
            </label>
            <select
              value={group}
              onChange={(e) => setGroup(e.target.value as SizingGarmentGroup)}
              className="w-full border border-mira-border px-3 py-2 text-sm"
            >
              <option value="SHIRTS">Shirts &amp; Tops (XS–XL · 5 points incl. Collar)</option>
              <option value="TROUSERS">Trousers &amp; Bottoms (28–36 · 6 points incl. Front Rise &amp; Thigh)</option>
              <option value="DRESSES">Dresses &amp; Co-ords (XS–XL · 4 points incl. Hip)</option>
            </select>
          </div>
        </div>

        <input
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Measurement & ease notes (optional)"
          className="w-full border border-mira-border px-3 py-2 text-xs"
        />

        <div className="overflow-x-auto border border-mira-border">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-mira-surface border-b border-mira-border">
              <tr>
                <th className="p-3">Size</th>
                {points.map((pt) => (
                  <th key={pt.key} className="p-3" title={pt.measurementMethod}>
                    {pt.shortLabel}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-mira-border">
              {sizes.map((sz) => (
                <tr key={sz}>
                  <td className="p-3 font-semibold">{sz}</td>
                  {points.map((pt) => {
                    const rawVal = grid[sz]?.[pt.key] || "";
                    const parsedCm = Number(rawVal);
                    return (
                      <td key={pt.key} className="p-2 align-top">
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          placeholder="0.0"
                          value={rawVal}
                          onChange={(e) =>
                            setGrid((prev) => ({
                              ...prev,
                              [sz]: { ...(prev[sz] || {}), [pt.key]: e.target.value },
                            }))
                          }
                          className="w-24 border border-mira-border px-2 py-1 text-xs tabular-nums"
                        />
                        {parsedCm > 0 && (
                          <div className="mt-0.5 text-[10px] text-mira-ink-muted tabular-nums">
                            {cmToInches(parsedCm)} in
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Button type="submit">Save Approved Size Chart</Button>
      </form>
    </div>
  );
}
