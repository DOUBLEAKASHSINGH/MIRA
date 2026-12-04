"use client";

import { useState } from "react";
import { X, Ruler } from "lucide-react";
import type { FitLabel } from "@prisma/client";
import { FIT_EASE_ORDER, getFitEaseProfile } from "@/lib/sizing/standards";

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
  selectedSizeLabel,
}: {
  isOpen: boolean;
  onClose: () => void;
  productName: string;
  sizeGuide: SizeGuideData;
  selectedSizeLabel?: string;
}) {
  const [unit, setUnit] = useState<"cm" | "in">("cm");

  if (!isOpen) return null;

  const fitProfile = getFitEaseProfile(sizeGuide.fitLabel);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <div className="relative z-10 max-h-[90vh] w-full max-w-4xl overflow-y-auto bg-white border border-mira-border p-6 sm:p-8 shadow-2xl">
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

        {/* Intended Fit & Ease Communication + Unit Toggle */}
        <div className="mt-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4 bg-mira-canvas border border-mira-border p-4">
          <div className="space-y-2 text-xs flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-mira-ink-primary uppercase tracking-wider">
                Fit: {fitProfile.shortTag} ({sizeGuide.fitLabel})
              </span>
              <span className="border border-mira-bronze/40 bg-white px-2 py-0.5 text-[11px] text-mira-bronze font-medium">
                {fitProfile.easeRangeCm}
              </span>
            </div>

            {/* Visual Fit Scale */}
            <div className="grid grid-cols-4 gap-1 max-w-md pt-0.5">
              {FIT_EASE_ORDER.map((step) => {
                const active = step === sizeGuide.fitLabel;
                return (
                  <div
                    key={step}
                    className={`border px-2 py-1 text-center text-[10px] uppercase tracking-wider ${
                      active
                        ? "border-mira-ink-primary bg-mira-ink-primary text-mira-canvas font-semibold"
                        : "border-mira-border bg-white text-mira-ink-muted"
                    }`}
                  >
                    {step}
                  </div>
                );
              })}
            </div>

            <p className="text-mira-ink-secondary">
              {sizeGuide.easeNotes || fitProfile.drapeSummary}
            </p>
            <p className="text-[11px] text-mira-ink-muted">
              {fitProfile.bodyGuidance} · <strong>Finished garment laid flat</strong> (not body measurements) — lay a favourite existing piece flat to compare.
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
              {sizeGuide.rows.map((row) => {
                const isSelected = selectedSizeLabel === row.size;
                return (
                  <tr
                    key={row.size}
                    className={
                      isSelected
                        ? "bg-mira-bronze/10 font-medium"
                        : "hover:bg-mira-canvas/60"
                    }
                  >
                    <td className="py-3 px-4 font-semibold text-mira-ink-primary whitespace-nowrap">
                      {row.size}
                      {isSelected && (
                        <span className="ml-2 text-[10px] uppercase tracking-wider text-mira-bronze">
                          Selected
                        </span>
                      )}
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
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Garment-Specific Flat-Garment Diagram & Method */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-6 items-center border-t border-mira-border pt-5">
          <div className="bg-mira-canvas border border-mira-border p-4 flex items-center justify-center">
            {sizeGuide.garmentGroup === "TROUSERS" ? (
              <svg viewBox="0 0 240 210" className="w-52 h-44 text-mira-ink-primary">
                <path
                  d="M65 25 L175 25 L186 188 L138 188 L120 92 L102 188 L54 188 Z"
                  fill="#EFECE6"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                {/* Waist */}
                <line x1="65" y1="30" x2="175" y2="30" stroke="#8C5E3C" strokeWidth="1.5" strokeDasharray="3 2" />
                <text x="120" y="16" textAnchor="middle" fontSize="8.5" fill="#181816">WAIST</text>
                {/* Hip */}
                <line x1="60" y1="64" x2="180" y2="64" stroke="#8C5E3C" strokeWidth="1.5" strokeDasharray="3 2" />
                <text x="120" y="59" textAnchor="middle" fontSize="8.5" fill="#181816">HIP</text>
                {/* Front Rise */}
                <line x1="120" y1="25" x2="120" y2="92" stroke="#8C5E3C" strokeWidth="1.3" />
                <text x="124" y="82" fontSize="8" fill="#181816">RISE</text>
                {/* Thigh */}
                <line x1="59" y1="108" x2="112" y2="108" stroke="#8C5E3C" strokeWidth="1.3" strokeDasharray="3 2" />
                <text x="85" y="103" textAnchor="middle" fontSize="8" fill="#181816">THIGH</text>
                {/* Inseam */}
                <line x1="125" y1="92" x2="140" y2="186" stroke="#8C5E3C" strokeWidth="1.3" />
                <text x="163" y="142" fontSize="8.5" fill="#181816">INSEAM</text>
                {/* Leg Opening */}
                <line x1="54" y1="194" x2="102" y2="194" stroke="#8C5E3C" strokeWidth="1.5" />
                <text x="78" y="205" textAnchor="middle" fontSize="8" fill="#181816">HEM OPENING</text>
              </svg>
            ) : sizeGuide.garmentGroup === "DRESSES" ? (
              <svg viewBox="0 0 240 210" className="w-52 h-44 text-mira-ink-primary">
                <path
                  d="M84 22 L100 18 L120 32 L140 18 L156 22 L176 58 L160 80 L152 72 L154 96 L176 188 L64 188 L86 96 L88 72 L80 80 L64 58 Z"
                  fill="#EFECE6"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                {/* Bust */}
                <line x1="86" y1="74" x2="154" y2="74" stroke="#8C5E3C" strokeWidth="1.5" strokeDasharray="3 2" />
                <text x="120" y="69" textAnchor="middle" fontSize="8.5" fill="#181816">BUST (FLAT)</text>
                {/* Waist */}
                <line x1="86" y1="100" x2="154" y2="100" stroke="#8C5E3C" strokeWidth="1.5" strokeDasharray="3 2" />
                <text x="120" y="95" textAnchor="middle" fontSize="8.5" fill="#181816">WAIST</text>
                {/* Hip */}
                <line x1="77" y1="134" x2="163" y2="134" stroke="#8C5E3C" strokeWidth="1.5" strokeDasharray="3 2" />
                <text x="120" y="129" textAnchor="middle" fontSize="8.5" fill="#181816">HIP</text>
                {/* Total Length */}
                <line x1="186" y1="22" x2="186" y2="188" stroke="#8C5E3C" strokeWidth="1.3" />
                <text x="191" y="110" fontSize="8" fill="#181816">LENGTH</text>
              </svg>
            ) : (
              <svg viewBox="0 0 240 210" className="w-52 h-44 text-mira-ink-primary">
                <path
                  d="M80 28 L100 20 L120 30 L140 20 L160 28 L210 70 L190 95 L166 74 L166 180 L74 180 L74 74 L50 95 L30 70 Z"
                  fill="#EFECE6"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                {/* Collar */}
                <path d="M100 20 Q120 36 140 20" fill="none" stroke="#8C5E3C" strokeWidth="1.5" />
                <text x="120" y="12" textAnchor="middle" fontSize="8" fill="#181816">COLLAR</text>
                {/* Shoulder */}
                <line x1="80" y1="28" x2="160" y2="28" stroke="#8C5E3C" strokeWidth="1.4" strokeDasharray="3 2" />
                <text x="48" y="30" fontSize="8" fill="#181816">SHOULDER</text>
                {/* Chest Flat */}
                <line x1="74" y1="84" x2="166" y2="84" stroke="#8C5E3C" strokeWidth="1.5" strokeDasharray="3 2" />
                <text x="120" y="79" textAnchor="middle" fontSize="8.5" fill="#181816">CHEST (FLAT)</text>
                {/* Sleeve */}
                <line x1="164" y1="26" x2="214" y2="68" stroke="#8C5E3C" strokeWidth="1.3" />
                <text x="195" y="42" fontSize="8" fill="#181816">SLEEVE</text>
                {/* Length */}
                <line x1="120" y1="30" x2="120" y2="180" stroke="#8C5E3C" strokeWidth="1.2" />
                <text x="125" y="140" fontSize="8.5" fill="#181816">LENGTH</text>
              </svg>
            )}
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs uppercase tracking-[0.12em] font-semibold text-mira-ink-primary">
              How We Measure ({sizeGuide.garmentGroup})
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
