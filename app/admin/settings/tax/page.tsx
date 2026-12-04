"use client";

import { useEffect, useState } from "react";
import Decimal from "decimal.js";
import { INDIAN_STATES } from "@/lib/utils/state";
import { Button } from "@/components/ui/button";

interface TaxRateRow {
  id: string;
  hsnCode: string;
  thresholdPaise: number | string;
  rateBpsBelow: number;
  rateBpsAbove: number;
  taxCategory?: { name: string };
}

export default function AdminTaxSettingsPage() {
  const [legalName, setLegalName] = useState("MIRA Apparel Private Limited");
  const [tradeName, setTradeName] = useState("MIRA");
  const [gstin, setGstin] = useState("07AABCM1234F1Z5");
  const [stateSubdivisionCode, setStateSubdivisionCode] = useState("IN-DL");
  const [addressLine1, setAddressLine1] = useState("");
  const [addressCity, setAddressCity] = useState("");
  const [addressPostalCode, setAddressPostalCode] = useState("");
  const [pricesIncludeTax, setPricesIncludeTax] = useState(true);
  const [invoicePrefix, setInvoicePrefix] = useState("MIRA-INV");
  const [creditNotePrefix, setCreditNotePrefix] = useState("MIRA-CN");
  const [message, setMessage] = useState<string | null>(null);

  const [taxRates, setTaxRates] = useState<TaxRateRow[]>([]);
  const [hsnCode, setHsnCode] = useState("6205");
  const [thresholdInr, setThresholdInr] = useState("1000");
  const [rateBelowPct, setRateBelowPct] = useState("5");
  const [rateAbovePct, setRateAbovePct] = useState("12");
  const [rateMessage, setRateMessage] = useState<string | null>(null);

  async function loadTaxConfig() {
    const res = await fetch("/api/admin/tax-settings");
    if (!res.ok) return;
    const json = await res.json();
    const s = json?.data?.settings;
    if (s) {
      setLegalName(s.legalName);
      setTradeName(s.tradeName);
      setGstin(s.gstin);
      setStateSubdivisionCode(s.stateSubdivisionCode);
      setPricesIncludeTax(s.pricesIncludeTax);
      setInvoicePrefix(s.invoicePrefix);
      setCreditNotePrefix(s.creditNotePrefix);
      const addr = (s.registeredAddress ?? {}) as Record<string, string>;
      setAddressLine1(addr.line1 ?? "");
      setAddressCity(addr.city ?? "");
      setAddressPostalCode(addr.postalCode ?? "");
    }
    if (Array.isArray(json?.data?.taxRates)) {
      setTaxRates(json.data.taxRates);
    }
  }

  useEffect(() => {
    void loadTaxConfig();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    const res = await fetch("/api/admin/tax-settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        legalName,
        tradeName,
        gstin,
        stateSubdivisionCode,
        registeredAddress: {
          line1: addressLine1,
          city: addressCity,
          postalCode: addressPostalCode,
        },
        pricesIncludeTax,
        invoicePrefix,
        creditNotePrefix,
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      setMessage(json.error?.message || "Update failed.");
      return;
    }
    setMessage("Tax settings saved.");
  }

  async function handleSaveTaxRate(e: React.FormEvent) {
    e.preventDefault();
    setRateMessage(null);
    try {
      const thresholdPaise = Number(
        new Decimal(thresholdInr || "0").mul(100).toDecimalPlaces(0, Decimal.ROUND_HALF_UP).toFixed(0)
      );
      const rateBpsBelow = Number(
        new Decimal(rateBelowPct || "0").mul(100).toDecimalPlaces(0, Decimal.ROUND_HALF_UP).toFixed(0)
      );
      const rateBpsAbove = Number(
        new Decimal(rateAbovePct || "0").mul(100).toDecimalPlaces(0, Decimal.ROUND_HALF_UP).toFixed(0)
      );

      const res = await fetch("/api/admin/tax-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hsnCode,
          thresholdPaise,
          rateBpsBelow,
          rateBpsAbove,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setRateMessage(json.error?.message || "Failed to save HSN tax slab.");
        return;
      }
      setRateMessage(`Saved GST slab for HSN ${hsnCode}.`);
      await loadTaxConfig();
    } catch {
      setRateMessage("Enter valid numeric threshold and GST percentages.");
    }
  }

  return (
    <div className="max-w-3xl space-y-8">
      <div className="border-b border-mira-border pb-4">
        <h1 className="font-serif text-3xl">GST &amp; Seller Registration Settings</h1>
        <p className="text-xs text-mira-ink-secondary">
          Drives CGST/SGST vs IGST place-of-supply determination across checkout and sequential invoicing.
        </p>
      </div>

      <form onSubmit={handleSave} className="border border-mira-border bg-white p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] uppercase tracking-widest mb-1">Legal Entity Name</label>
            <input type="text" required value={legalName} onChange={(e) => setLegalName(e.target.value)} className="w-full border border-mira-border px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-widest mb-1">Trade Name</label>
            <input type="text" required value={tradeName} onChange={(e) => setTradeName(e.target.value)} className="w-full border border-mira-border px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-widest mb-1">Seller GSTIN (15-char)</label>
            <input type="text" required maxLength={15} value={gstin} onChange={(e) => setGstin(e.target.value)} className="w-full border border-mira-border px-3 py-2 text-sm uppercase" />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-widest mb-1">Dispatch State</label>
            <select value={stateSubdivisionCode} onChange={(e) => setStateSubdivisionCode(e.target.value)} className="w-full border border-mira-border px-3 py-2 text-sm">
              {INDIAN_STATES.map((s) => (
                <option key={s.stateSubdivisionCode} value={s.stateSubdivisionCode}>
                  {s.name} ({s.gstStateCode})
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] uppercase tracking-widest mb-1">Registered Address Line</label>
            <input
              type="text"
              placeholder="Atelier & Dispatch Unit, Okhla Phase III"
              value={addressLine1}
              onChange={(e) => setAddressLine1(e.target.value)}
              className="w-full border border-mira-border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-widest mb-1">Registered City</label>
            <input
              type="text"
              placeholder="New Delhi"
              value={addressCity}
              onChange={(e) => setAddressCity(e.target.value)}
              className="w-full border border-mira-border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-widest mb-1">Registered PIN Code</label>
            <input
              type="text"
              maxLength={6}
              placeholder="110020"
              value={addressPostalCode}
              onChange={(e) => setAddressPostalCode(e.target.value)}
              className="w-full border border-mira-border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-widest mb-1">Invoice Prefix</label>
            <input type="text" required value={invoicePrefix} onChange={(e) => setInvoicePrefix(e.target.value)} className="w-full border border-mira-border px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-widest mb-1">Credit Note Prefix</label>
            <input type="text" required value={creditNotePrefix} onChange={(e) => setCreditNotePrefix(e.target.value)} className="w-full border border-mira-border px-3 py-2 text-sm" />
          </div>
        </div>
        <label className="inline-flex items-center gap-2 text-xs">
          <input type="checkbox" checked={pricesIncludeTax} onChange={(e) => setPricesIncludeTax(e.target.checked)} />
          Catalogue prices are GST-inclusive (Indian MRP Standard)
        </label>
        <div>
          <Button type="submit">Save Tax Configuration</Button>
        </div>
        {message && <p className="text-xs text-mira-success">{message}</p>}
      </form>

      {/* HSN Tax Rate Slabs */}
      <section className="space-y-4">
        <div>
          <h2 className="font-serif text-2xl">Configurable HSN GST Slabs</h2>
          <p className="text-xs text-mira-ink-secondary">
            Database-driven apparel GST slabs (never hardcoded). Provisional until validated by your CA.
          </p>
        </div>

        <form onSubmit={handleSaveTaxRate} className="border border-mira-border bg-white p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] uppercase tracking-widest mb-1">HSN Code</label>
              <input
                type="text"
                required
                value={hsnCode}
                onChange={(e) => setHsnCode(e.target.value)}
                className="w-full border border-mira-border px-3 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-widest mb-1">Threshold (₹)</label>
              <input
                type="number"
                min="0"
                step="1"
                required
                value={thresholdInr}
                onChange={(e) => setThresholdInr(e.target.value)}
                className="w-full border border-mira-border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-widest mb-1">Rate ≤ Threshold (%)</label>
              <input
                type="number"
                min="0"
                max="50"
                step="0.01"
                required
                value={rateBelowPct}
                onChange={(e) => setRateBelowPct(e.target.value)}
                className="w-full border border-mira-border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-widest mb-1">Rate &gt; Threshold (%)</label>
              <input
                type="number"
                min="0"
                max="50"
                step="0.01"
                required
                value={rateAbovePct}
                onChange={(e) => setRateAbovePct(e.target.value)}
                className="w-full border border-mira-border px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button type="submit" size="sm">Add / Update HSN Slab</Button>
            {rateMessage && <span className="text-xs text-mira-ink-secondary">{rateMessage}</span>}
          </div>
        </form>

        <div className="border border-mira-border bg-white overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-mira-surface border-b border-mira-border uppercase text-[11px]">
              <tr>
                <th className="p-3">HSN Code</th>
                <th className="p-3">Category</th>
                <th className="p-3">Threshold (₹)</th>
                <th className="p-3">≤ Threshold</th>
                <th className="p-3">&gt; Threshold</th>
                <th className="p-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-mira-border">
              {taxRates.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-4 text-center text-mira-ink-secondary">
                    No HSN slabs configured yet. Add one above.
                  </td>
                </tr>
              ) : (
                taxRates.map((rate) => {
                  const thresholdRs = new Decimal(rate.thresholdPaise.toString()).div(100).toFixed(0);
                  const below = new Decimal(rate.rateBpsBelow).div(100).toFixed(2);
                  const above = new Decimal(rate.rateBpsAbove).div(100).toFixed(2);
                  return (
                    <tr key={rate.id}>
                      <td className="p-3 font-mono font-medium">{rate.hsnCode}</td>
                      <td className="p-3 text-mira-ink-secondary">{rate.taxCategory?.name ?? "Apparel"}</td>
                      <td className="p-3 tabular-nums">₹{thresholdRs}</td>
                      <td className="p-3 tabular-nums">{below}%</td>
                      <td className="p-3 tabular-nums">{above}%</td>
                      <td className="p-3">
                        <button
                          type="button"
                          onClick={() => {
                            setHsnCode(rate.hsnCode);
                            setThresholdInr(thresholdRs);
                            setRateBelowPct(below);
                            setRateAbovePct(above);
                          }}
                          className="underline text-mira-ink hover:text-mira-ink-secondary"
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
