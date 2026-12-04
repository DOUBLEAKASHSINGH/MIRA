"use client";

import { useEffect, useState } from "react";
import { Trash2, Plus, Pencil } from "lucide-react";
import { INDIAN_STATES } from "@/lib/utils/state";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface AddressItem {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  stateSubdivisionCode: string;
  gstStateCode: string;
  postalCode: string;
  isDefault: boolean;
}

export default function AccountAddressesPage() {
  const [addresses, setAddresses] = useState<AddressItem[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [label, setLabel] = useState("Home");
  const [recipientName, setRecipientName] = useState("");
  const [phone, setPhone] = useState("");
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [city, setCity] = useState("");
  const [stateSubdivisionCode, setStateSubdivisionCode] = useState("IN-DL");
  const [postalCode, setPostalCode] = useState("");
  const [isDefault, setIsDefault] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/account/addresses");
    const json = await res.json();
    if (json.success) setAddresses(json.data.addresses);
  }

  useEffect(() => {
    load();
  }, []);

  function resetForm() {
    setEditingId(null);
    setLabel("Home");
    setRecipientName("");
    setPhone("");
    setLine1("");
    setLine2("");
    setCity("");
    setStateSubdivisionCode("IN-DL");
    setPostalCode("");
    setIsDefault(true);
    setShowForm(false);
  }

  function startEdit(addr: AddressItem) {
    setEditingId(addr.id);
    setLabel(addr.label);
    setRecipientName(addr.recipientName);
    setPhone(addr.phone);
    setLine1(addr.line1);
    setLine2(addr.line2 || "");
    setCity(addr.city);
    setStateSubdivisionCode(addr.stateSubdivisionCode);
    setPostalCode(addr.postalCode);
    setIsDefault(addr.isDefault);
    setShowForm(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/account/addresses", {
      method: editingId ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...(editingId ? { id: editingId } : {}),
        label,
        recipientName,
        phone,
        line1,
        line2,
        city,
        stateSubdivisionCode,
        postalCode,
        isDefault,
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      setError(json.error?.message || "Failed to save address");
      return;
    }
    resetForm();
    load();
  }

  async function setAsDefault(id: string) {
    await fetch("/api/account/addresses", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, setDefaultOnly: true }),
    });
    load();
  }

  async function handleDelete(id: string) {
    await fetch(`/api/account/addresses?id=${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-2xl">Saved Indian Addresses</h2>
        <Button
          size="sm"
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
          className="gap-1.5"
        >
          <Plus className="h-3.5 w-3.5" /> Add Address
        </Button>
      </div>

      {showForm && (
        <form onSubmit={handleSave} className="border border-mira-border bg-white p-6 space-y-4">
          <h3 className="text-xs uppercase tracking-widest font-semibold">
            {editingId ? "Edit Address" : "New Indian Address"}
          </h3>
          {error && (
            <div className="border border-red-200 bg-red-50 p-3 text-xs text-mira-danger">
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              required
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Label (Home / Office)"
              className="border border-mira-border px-3 py-2 text-xs"
            />
            <input
              type="text"
              required
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
              placeholder="Recipient Full Name"
              className="border border-mira-border px-3 py-2 text-xs"
            />
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="10-digit Mobile (+91)"
              className="border border-mira-border px-3 py-2 text-xs"
            />
            <input
              type="text"
              required
              maxLength={6}
              value={postalCode}
              onChange={(e) => setPostalCode(e.target.value.replace(/\D/g, ""))}
              placeholder="6-digit PIN Code"
              className="border border-mira-border px-3 py-2 text-xs"
            />
          </div>
          <input
            type="text"
            required
            value={line1}
            onChange={(e) => setLine1(e.target.value)}
            placeholder="House / Flat / Building & Street"
            className="w-full border border-mira-border px-3 py-2 text-xs"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="City"
              className="border border-mira-border px-3 py-2 text-xs"
            />
            <select
              value={stateSubdivisionCode}
              onChange={(e) => setStateSubdivisionCode(e.target.value)}
              className="border border-mira-border px-3 py-2 text-xs"
            >
              {INDIAN_STATES.map((st) => (
                <option key={st.stateSubdivisionCode} value={st.stateSubdivisionCode}>
                  {st.name} (GST: {st.gstStateCode})
                </option>
              ))}
            </select>
          </div>
          <label className="inline-flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
            />
            Set as default shipping address
          </label>
          <div className="flex gap-2">
            <Button type="submit" size="sm">
              {editingId ? "Update Address" : "Save Address"}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={resetForm}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {addresses.map((addr) => (
          <div key={addr.id} className="border border-mira-border bg-white p-5 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="font-semibold uppercase tracking-wider">{addr.label}</span>
                {addr.isDefault && <Badge variant="success">Default</Badge>}
              </div>
              <div className="flex items-center gap-2">
                {!addr.isDefault && (
                  <button
                    onClick={() => setAsDefault(addr.id)}
                    className="underline text-[11px] text-mira-bronze"
                  >
                    Set Default
                  </button>
                )}
                <button
                  onClick={() => startEdit(addr)}
                  className="text-mira-ink-muted hover:text-mira-ink-primary"
                  aria-label="Edit address"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => handleDelete(addr.id)}
                  className="text-mira-ink-muted hover:text-mira-danger"
                  aria-label="Delete address"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <p className="font-medium text-mira-ink-primary">{addr.recipientName}</p>
            <p className="text-mira-ink-secondary">{addr.line1}</p>
            <p className="text-mira-ink-secondary">
              {addr.city}, {addr.stateSubdivisionCode} (GST {addr.gstStateCode}) - {addr.postalCode}
            </p>
            <p className="text-mira-ink-muted">Phone: +91 {addr.phone}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
