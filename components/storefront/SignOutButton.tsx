"use client";

import { signOut } from "next-auth/react";
import { LogOut } from "lucide-react";

export function SignOutButton({ callbackUrl = "/" }: { callbackUrl?: string }) {
  return (
    <button
      type="button"
      onClick={() => signOut({ callbackUrl })}
      className="inline-flex items-center gap-2 text-xs uppercase tracking-widest text-mira-danger hover:underline"
    >
      <LogOut className="h-3.5 w-3.5" /> Sign Out
    </button>
  );
}
