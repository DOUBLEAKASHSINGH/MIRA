"use client";

import { useEffect, useState } from "react";
import { INDIAN_STATES } from "@/lib/utils/state";
import { Button } from "@/components/ui/button";

export default function AdminTaxSettingsPage() {
  const [legalName, setLegalName] = useState("MIRA Apparel Private Limited");
  const [tradeName, setTradeName] = useState("MIRA");
  const [gstin, setGstin] = useState("07AABCM1234F1Z5");
  const [stateSubdivisionCode, setStateSubdivisionCode] = useState("IN-DL");
  const [pricesIncludeTax, setPricesIncludeTax] = useState(true);
  const [invoicePrefix, setInvoicePrefix] = useState("MIRA-INV");
  const [creditNotePrefix, setCreditNotePrefix] = useState("MIRA-CN");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/tax-settings")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        const s = json?.data?.settings;
        if (s) {
          setLegalName(s.legalName);
          setTradeName(s.tradeName);
          setGstin(s.gstin);
          setStateSubdivisionCode(s.stateSubdivisionCode);
          setPricesIncludeTax(s.pricesIncludeTax);
          setInvoicePrefix(s.invoicePrefix);
          setCreditNotePrefix(s.creditNotePrefix);
        }
      });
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

  return (
    <div className="max-w-2xl space-y-6">
      <div className="border-b border-mira-border pb-4">
        <h1 className="font-serif text-3xl">GST &amp; Seller Registration Settings</h1>
        <p className="text-xs text-mira-ink-secondary">
          Drives CGST/SGST vs IGST place-of-supply determination across checkout and invoicing.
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
    </div>
  );
}
