"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export default function ResetPasswordTokenPage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: params.token, password }),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok || !json.success) {
      setError(json.error?.message || "Invalid or expired token.");
      return;
    }
    router.push("/auth/login");
  }

  return (
    <div className="min-h-screen bg-mira-canvas flex items-center justify-center p-4">
      <div className="w-full max-w-md border border-mira-border bg-white p-8 space-y-6">
        <div className="text-center">
          <Link href="/" className="font-serif text-3xl tracking-[0.26em] uppercase">
            M I R A
          </Link>
          <h1 className="mt-4 font-serif text-2xl">Choose New Password</h1>
        </div>
        {error && (
          <div className="border border-red-200 bg-red-50 p-3 text-xs text-mira-danger">
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="New password (min 8 chars)"
            className="w-full border border-mira-border px-3 py-2.5 text-sm"
          />
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? "Updating..." : "Update Password"}
          </Button>
        </form>
      </div>
    </div>
  );
}
