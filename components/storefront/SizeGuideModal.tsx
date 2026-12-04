"use client";

import { useState } from "react";
import { X, Ruler } from "lucide-react";
import type { FitLabel } from "@prisma/client";

export interface SizeGuideData {
  chartName: string;
  garmentGroup: string;
  fitLabel: FitLabel;
  easeNotes: string | null;
  columns: Array<{ key: string; label: string; method: string }>;
  rows: Array<{
    size: string;
    values: Record<string, { cm: number; in: number }>;
  }>;
  tolerances: Array<{ label: string; lowerCm: number; upperCm: number }>;
}

export function SizeGuideModal({
  isOpen,
  onClose,
  productName,
  sizeGuide,
}: {
  isOpen: boolean;
  onClose: () => void;
  productName: string;
  sizeGuide: SizeGuideData;
}) {
  const [unit, setUnit] = useState<"cm" | "in">("cm");

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <div className="relative z-10 max-h-[90vh] w-full max-w-3xl overflow-y-auto bg-white border border-mira-border p-6 sm:p-8 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-mira-border pb-4">
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-mira-bronze font-medium">
              <Ruler className="h-3.5 w-3.5" />
              Indian-Market Finished Garment Sizing
            </div>
            <h2 className="mt-1 font-serif text-2xl text-mira-ink-primary">
              Size Guide — {productName}
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close size guide"
            className="p-1.5 text-mira-ink-secondary hover:text-mira-ink-primary"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Fit Notice & Unit Toggle */}
        <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-mira-canvas border border-mira-border p-4">
          <div className="space-y-1 text-xs">
            <p className="font-semibold text-mira-ink-primary uppercase tracking-wider">
              Fit: {sizeGuide.fitLabel} Cut
            </p>
            <p className="text-mira-ink-secondary">
              {sizeGuide.easeNotes ||
                "Measurements represent the finished garment laid flat with intended ease, not body measurements."}
            </p>
            <p className="text-[11px] text-mira-ink-muted">
              Tip: Measure your best-fitting existing garment laid flat on a table and compare.
            </p>
          </div>

          <div className="inline-flex shrink-0 border border-mira-ink-primary bg-white self-start">
            <button
              type="button"
              onClick={() => setUnit("cm")}
              className={`px-3.5 py-1.5 text-xs uppercase tracking-widest font-medium ${
                unit === "cm"
                  ? "bg-mira-ink-primary text-mira-canvas"
                  : "text-mira-ink-primary hover:bg-mira-surface"
              }`}
            >
              CM
            </button>
            <button
              type="button"
              onClick={() => setUnit("in")}
              className={`px-3.5 py-1.5 text-xs uppercase tracking-widest font-medium ${
                unit === "in"
                  ? "bg-mira-ink-primary text-mira-canvas"
                  : "text-mira-ink-primary hover:bg-mira-surface"
              }`}
            >
              INCHES
            </button>
          </div>
        </div>

        {/* Measurement Table */}
        <div className="mt-5 overflow-x-auto border border-mira-border">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-mira-surface border-b border-mira-border">
                <th className="py-3 px-4 font-semibold uppercase tracking-wider text-mira-ink-primary">
                  Size
                </th>
                {sizeGuide.columns.map((col) => (
                  <th
                    key={col.key}
                    className="py-3 px-4 font-semibold uppercase tracking-wider text-mira-ink-primary"
                  >
                    {col.label} ({unit})
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-mira-border">
              {sizeGuide.rows.map((row) => (
                <tr key={row.size} className="hover:bg-mira-canvas/60">
                  <td className="py-3 px-4 font-semibold text-mira-ink-primary">
                    {row.size}
                  </td>
                  {sizeGuide.columns.map((col) => {
                    const val = row.values[col.key];
                    return (
                      <td
                        key={col.key}
                        className="py-3 px-4 tabular-nums text-mira-ink-secondary"
                      >
                        {val
                          ? `${unit === "cm" ? val.cm.toFixed(1) : val.in.toFixed(1)} ${unit}`
                          : "—"}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Flat-Garment Diagram & Method */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-6 items-center border-t border-mira-border pt-5">
          <div className="bg-mira-canvas border border-mira-border p-4 flex items-center justify-center">
            {sizeGuide.garmentGroup === "TROUSERS" ? (
              <svg viewBox="0 0 220 200" className="w-44 h-40 text-mira-ink-primary">
                <path
                  d="M60 20 L160 20 L170 180 L125 180 L110 85 L95 180 L50 180 Z"
                  fill="#EFECE6"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <line x1="60" y1="26" x2="160" y2="26" stroke="#8C5E3C" strokeWidth="1.5" strokeDasharray="3 2" />
                <text x="110" y="14" textAnchor="middle" fontSize="9" fill="#181816">WAIST</text>
                <line x1="55" y1="62" x2="165" y2="62" stroke="#8C5E3C" strokeWidth="1.5" strokeDasharray="3 2" />
                <text x="110" y="57" textAnchor="middle" fontSize="9" fill="#181816">HIP</text>
                <line x1="115" y1="85" x2="128" y2="178" stroke="#8C5E3C" strokeWidth="1.5" />
                <text x="148" y="135" fontSize="9" fill="#181816">INSEAM</text>
              </svg>
            ) : (
              <svg viewBox="0 0 220 200" className="w-44 h-40 text-mira-ink-primary">
                <path
                  d="M70 25 L90 20 L110 30 L130 20 L150 25 L195 65 L175 88 L155 70 L155 175 L65 175 L65 70 L45 88 L25 65 Z"
                  fill="#EFECE6"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <line x1="70" y1="22" x2="150" y2="22" stroke="#8C5E3C" strokeWidth="1.5" strokeDasharray="3 2" />
                <text x="110" y="14" textAnchor="middle" fontSize="9" fill="#181816">SHOULDER</text>
                <line x1="65" y1="78" x2="155" y2="78" stroke="#8C5E3C" strokeWidth="1.5" strokeDasharray="3 2" />
                <text x="110" y="73" textAnchor="middle" fontSize="9" fill="#181816">CHEST (FLAT)</text>
                <line x1="110" y1="30" x2="110" y2="175" stroke="#8C5E3C" strokeWidth="1.2" />
                <text x="115" y="135" fontSize="9" fill="#181816">LENGTH</text>
              </svg>
            )}
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs uppercase tracking-[0.12em] font-semibold text-mira-ink-primary">
              How We Measure
            </h3>
            <ul className="space-y-1.5 text-xs text-mira-ink-secondary">
              {sizeGuide.columns.map((col, idx) => (
                <li key={col.key}>
                  <strong className="text-mira-ink-primary">
                    {idx + 1}. {col.label}:
                  </strong>{" "}
                  {col.method}
                </li>
              ))}
            </ul>
            <p className="text-[11px] text-mira-ink-muted pt-1">
              Handcrafted Atelier Tolerance: ±0.75 cm across finished dimensions verified during final QC.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
