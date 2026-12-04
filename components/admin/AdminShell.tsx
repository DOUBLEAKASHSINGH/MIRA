"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  FolderTree,
  Ruler,
  Factory,
  ClipboardCheck,
  Boxes,
  ShoppingCart,
  RotateCcw,
  FileText,
  TrendingUp,
  Settings,
  ExternalLink,
} from "lucide-react";
import { SignOutButton } from "@/components/storefront/SignOutButton";

const ADMIN_NAV = [
  { label: "Overview", href: "/admin", icon: LayoutDashboard },
  { label: "Products", href: "/admin/products", icon: Package },
  { label: "Categories", href: "/admin/categories", icon: FolderTree },
  { label: "Collections", href: "/admin/collections", icon: FolderTree },
  { label: "Indian Sizing", href: "/admin/sizing", icon: Ruler },
  { label: "Production Batches", href: "/admin/production", icon: Factory },
  { label: "QC Gate", href: "/admin/qc", icon: ClipboardCheck },
  { label: "Inventory Ledger", href: "/admin/inventory", icon: Boxes },
  { label: "Orders & Shipping", href: "/admin/orders", icon: ShoppingCart },
  { label: "Returns & Refunds", href: "/admin/returns", icon: RotateCcw },
  { label: "GST Invoices", href: "/admin/invoices", icon: FileText },
  { label: "Unit Economics", href: "/admin/profitability", icon: TrendingUp },
  { label: "Tax Settings", href: "/admin/settings/tax", icon: Settings },
];

export function AdminShell({
  userEmail,
  userRole,
  children,
}: {
  userEmail?: string | null;
  userRole: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen flex flex-col bg-mira-canvas text-mira-ink-primary">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 h-14 border-b border-mira-border bg-mira-ink-primary text-mira-canvas px-4 sm:px-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/admin" className="font-serif text-lg tracking-[0.22em] uppercase">
            M I R A · ATELIER ADMIN
          </Link>
          <span className="hidden sm:inline-block border border-mira-bronze/50 px-2 py-0.5 text-[10px] uppercase tracking-widest text-mira-canvas/80">
            {userRole}
          </span>
        </div>

        <div className="flex items-center gap-5 text-xs">
          <Link
            href="/"
            target="_blank"
            className="inline-flex items-center gap-1.5 text-mira-canvas/80 hover:text-white"
          >
            Live Storefront <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <span className="hidden md:inline text-mira-canvas/70">{userEmail}</span>
          <div className="bg-white/10 px-2.5 py-1 rounded-[2px]">
            <SignOutButton callbackUrl="/auth/admin-login" />
          </div>
        </div>
      </header>

      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Sidebar Navigation */}
        <aside className="w-full lg:w-60 shrink-0 border-b lg:border-b-0 lg:border-r border-mira-border bg-white p-3 flex lg:flex-col gap-1 overflow-x-auto">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 px-3 py-2 text-xs whitespace-nowrap transition-colors ${
                  active
                    ? "bg-mira-ink-primary text-mira-canvas font-medium"
                    : "text-mira-ink-secondary hover:bg-mira-surface hover:text-mira-ink-primary"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </aside>

        {/* Main Workspace */}
        <main className="flex-1 p-4 sm:p-8 max-w-[1360px] w-full">
          {children}
        </main>
      </div>
    </div>
  );
}
