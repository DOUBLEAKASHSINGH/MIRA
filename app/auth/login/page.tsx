"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [hasGoogleOAuth, setHasGoogleOAuth] = useState(false);

  useEffect(() => {
    fetch("/api/auth/providers")
      .then((r) => (r.ok ? r.json() : null))
      .then((providers) => {
        if (providers?.google) setHasGoogleOAuth(true);
      })
      .catch(() => {});
  }, []);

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
      setError("Invalid email or password.");
      return;
    }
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
          <h1 className="mt-4 font-serif text-2xl">Sign In</h1>
          <p className="mt-1 text-xs text-mira-ink-secondary">
            Access your saved addresses, orders &amp; wishlist
          </p>
        </div>

        {error && (
          <div className="border border-red-200 bg-red-50 px-3 py-2 text-xs text-mira-danger">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] uppercase tracking-widest mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-mira-border px-3 py-2.5 text-sm focus:border-mira-ink-primary focus:outline-none"
            />
          </div>

          <div>
            <div className="flex justify-between mb-1.5">
              <label className="text-[11px] uppercase tracking-widest">Password</label>
              <Link
                href="/auth/forgot-password"
                className="text-[11px] text-mira-ink-secondary underline"
              >
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-mira-border px-3 py-2.5 text-sm focus:border-mira-ink-primary focus:outline-none"
            />
          </div>

          <Button type="submit" disabled={loading} className="w-full">
            {loading ? "Signing In..." : "Sign In"}
          </Button>
        </form>

        <div className="space-y-2">
          <div className="relative flex py-1 items-center">
            <div className="flex-grow border-t border-mira-border" />
            <span className="shrink mx-3 text-[10px] uppercase tracking-widest text-mira-ink-muted">
              Or
            </span>
            <div className="flex-grow border-t border-mira-border" />
          </div>

          <Button
            type="button"
            variant="outline"
            disabled={!hasGoogleOAuth}
            onClick={() => signIn("google", { callbackUrl: "/account" })}
            className="w-full"
          >
            {hasGoogleOAuth
              ? "Continue with Google"
              : "Google OAuth (Configure AUTH_GOOGLE_ID in .env)"}
          </Button>
        </div>

        <div className="border-t border-mira-border pt-4 text-center text-xs text-mira-ink-secondary space-y-2">
          <p>
            New to MIRA?{" "}
            <Link href="/auth/register" className="text-mira-ink-primary underline font-medium">
              Create an Account
            </Link>
          </p>
          <p>
            Staff member?{" "}
            <Link href="/auth/admin-login" className="text-mira-bronze underline">
              Admin Portal Login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
