"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Shield } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });
    setLoading(false);
    if (res?.error) {
      setError("Invalid administrator credentials.");
      return;
    }
    router.push("/admin");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-mira-ink-primary text-mira-canvas flex items-center justify-center p-4">
      <div className="w-full max-w-md border border-mira-ink-secondary/40 bg-white text-mira-ink-primary p-8 space-y-6">
        <div className="text-center">
          <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-widest text-mira-bronze font-semibold">
            <Shield className="h-3.5 w-3.5" /> MIRA Operations Portal
          </div>
          <h1 className="mt-2 font-serif text-3xl">Staff Sign In</h1>
          <p className="mt-1 text-xs text-mira-ink-secondary">
            Role-protected access for Admin, Catalogue Manager &amp; Fulfilment
          </p>
        </div>

        {error && (
          <div className="border border-red-200 bg-red-50 px-3 py-2 text-xs text-mira-danger">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] uppercase tracking-widest mb-1">
              Staff Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@mira.in"
              className="w-full border border-mira-border px-3 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-widest mb-1">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-mira-border px-3 py-2.5 text-sm"
            />
          </div>
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? "Authenticating..." : "Enter Operations Portal"}
          </Button>
        </form>

        <div className="border-t border-mira-border pt-4 text-center text-xs text-mira-ink-muted">
          <Link href="/" className="underline hover:text-mira-ink-primary">
            Return to Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
