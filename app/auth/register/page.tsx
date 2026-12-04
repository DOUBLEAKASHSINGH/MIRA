"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, phone, password }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      setLoading(false);
      setError(json.error?.message || "Could not create account.");
      return;
    }

    await signIn("credentials", { email, password, redirect: false });
    setLoading(false);
    router.push("/account");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-mira-canvas flex items-center justify-center p-4">
      <div className="w-full max-w-md border border-mira-border bg-white p-8 space-y-6">
        <div className="text-center">
          <Link href="/" className="font-serif text-3xl tracking-[0.26em] uppercase">
            M I R A
          </Link>
          <h1 className="mt-4 font-serif text-2xl">Create Account</h1>
          <p className="mt-1 text-xs text-mira-ink-secondary">
            Join MIRA for seamless order tracking and quick Indian checkout
          </p>
        </div>

        {error && (
          <div className="border border-red-200 bg-red-50 px-3 py-2 text-xs text-mira-danger">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] uppercase tracking-widest mb-1">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full border border-mira-border px-3 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-widest mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-mira-border px-3 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-widest mb-1">
              Mobile (+91 Optional)
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="9876543210"
              className="w-full border border-mira-border px-3 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-widest mb-1">
              Password (min 8 chars)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-mira-border px-3 py-2.5 text-sm"
            />
          </div>
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? "Creating..." : "Create Account"}
          </Button>
        </form>

        <p className="border-t border-mira-border pt-4 text-center text-xs text-mira-ink-secondary">
          Already registered?{" "}
          <Link href="/auth/login" className="text-mira-ink-primary underline font-medium">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
