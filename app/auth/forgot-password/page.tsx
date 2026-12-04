"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const json = await res.json();
    setLoading(false);
    setMessage(json.data?.message || "Password reset link issued.");
  }

  return (
    <div className="min-h-screen bg-mira-canvas flex items-center justify-center p-4">
      <div className="w-full max-w-md border border-mira-border bg-white p-8 space-y-6">
        <div className="text-center">
          <Link href="/" className="font-serif text-3xl tracking-[0.26em] uppercase">
            M I R A
          </Link>
          <h1 className="mt-4 font-serif text-2xl">Reset Password</h1>
        </div>
        {message && (
          <div className="border border-mira-success/30 bg-mira-success/5 p-3 text-xs text-mira-success">
            {message}
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your account email"
            className="w-full border border-mira-border px-3 py-2.5 text-sm"
          />
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? "Sending..." : "Request Reset Link"}
          </Button>
        </form>
        <p className="text-center text-xs">
          <Link href="/auth/login" className="underline">Back to Sign In</Link>
        </p>
      </div>
    </div>
  );
}
