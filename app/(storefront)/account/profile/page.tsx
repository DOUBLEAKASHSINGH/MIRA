"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

export default function AccountProfilePage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/account/profile")
      .then((r) => r.json())
      .then((json) => {
        if (json.success && json.data.profile) {
          setName(json.data.profile.name || "");
          setEmail(json.data.profile.email || "");
          setPhone(json.data.profile.phone || "");
        }
      });
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setStatus(null);
    const res = await fetch("/api/account/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        phone,
        ...(newPassword ? { newPassword } : {}),
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      setStatus(json.error?.message || "Update failed.");
      return;
    }
    setNewPassword("");
    setStatus("Profile updated successfully.");
  }

  return (
    <div className="max-w-lg space-y-6">
      <h2 className="font-serif text-2xl">Profile &amp; Security</h2>
      <form onSubmit={handleSave} className="border border-mira-border bg-white p-6 space-y-4">
        <div>
          <label className="block text-[11px] uppercase tracking-widest mb-1">Email</label>
          <input
            type="email"
            disabled
            value={email}
            className="w-full border border-mira-border bg-mira-surface px-3 py-2 text-sm text-mira-ink-muted"
          />
        </div>
        <div>
          <label className="block text-[11px] uppercase tracking-widest mb-1">Full Name</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full border border-mira-border px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-[11px] uppercase tracking-widest mb-1">Phone (+91)</label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full border border-mira-border px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-[11px] uppercase tracking-widest mb-1">
            New Password (leave blank to keep current)
          </label>
          <input
            type="password"
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full border border-mira-border px-3 py-2 text-sm"
          />
        </div>
        <Button type="submit">Save Changes</Button>
        {status && <p className="text-xs text-mira-success">{status}</p>}
      </form>
    </div>
  );
}
