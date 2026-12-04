"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

const GROUPS = {
  SHIRTS: {
    sizes: ["XS", "S", "M", "L", "XL"],
    points: [
      { key: "CHEST_CIRCUMFERENCE", label: "Chest (cm)" },
      { key: "SHOULDER_WIDTH", label: "Shoulder (cm)" },
      { key: "GARMENT_LENGTH", label: "Length (cm)" },
      { key: "SLEEVE_LENGTH", label: "Sleeve (cm)" },
    ],
  },
  TROUSERS: {
    sizes: ["28", "30", "32", "34", "36"],
    points: [
      { key: "WAIST", label: "Waist (cm)" },
      { key: "HIP", label: "Hip (cm)" },
      { key: "INSEAM", label: "Inseam (cm)" },
      { key: "LEG_OPENING", label: "Hem (cm)" },
    ],
  },
  DRESSES: {
    sizes: ["XS", "S", "M", "L", "XL"],
    points: [
      { key: "BUST", label: "Bust (cm)" },
      { key: "DRESS_WAIST", label: "Waist (cm)" },
      { key: "DRESS_LENGTH", label: "Length (cm)" },
    ],
  },
};

export default function NewSizeChartPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [group, setGroup] = useState<"SHIRTS" | "TROUSERS" | "DRESSES">("SHIRTS");
  const [notes, setNotes] = useState("");
  const [grid, setGrid] = useState<Record<string, Record<string, string>>>({});
  const [error, setError] = useState<string | null>(null);

  const cfg = GROUPS[group];

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const measurements = cfg.sizes.map((sz) => ({
      sizeLabel: sz,
      entries: cfg.points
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
    <div className="space-y-6 max-w-4xl">
      <h1 className="font-serif text-3xl">Create Custom Finished-Garment Size Chart</h1>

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
              onChange={(e) =>
                setGroup(e.target.value as "SHIRTS" | "TROUSERS" | "DRESSES")
              }
              className="w-full border border-mira-border px-3 py-2 text-sm"
            >
              <option value="SHIRTS">Shirts &amp; Tops (XS–XL)</option>
              <option value="TROUSERS">Trousers &amp; Bottoms (28–36)</option>
              <option value="DRESSES">Dresses &amp; Co-ords (XS–XL)</option>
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
                {cfg.points.map((pt) => (
                  <th key={pt.key} className="p-3">{pt.label}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-mira-border">
              {cfg.sizes.map((sz) => (
                <tr key={sz}>
                  <td className="p-3 font-semibold">{sz}</td>
                  {cfg.points.map((pt) => (
                    <td key={pt.key} className="p-2">
                      <input
                        type="number"
                        step="0.1"
                        placeholder="0.0"
                        value={grid[sz]?.[pt.key] || ""}
                        onChange={(e) =>
                          setGrid((prev) => ({
                            ...prev,
                            [sz]: { ...(prev[sz] || {}), [pt.key]: e.target.value },
                          }))
                        }
                        className="w-24 border border-mira-border px-2 py-1 text-xs tabular-nums"
                      />
                    </td>
                  ))}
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
