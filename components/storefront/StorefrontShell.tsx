"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  ShoppingBag,
  User,
  Heart,
  Menu,
  X,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import { useCartStore } from "@/store/cart-store";
import { CartDrawer } from "./CartDrawer";

export function StorefrontShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { cart, openDrawer } = useCartStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedMobileSection, setExpandedMobileSection] = useState<string | null>("women");

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearchOpen(false);
    router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
  }

  return (
    <div className="min-h-screen flex flex-col bg-mira-canvas text-mira-ink-primary">
      {/* Announcement Banner */}
      <div className="bg-mira-ink-primary text-mira-canvas text-[11px] uppercase tracking-[0.14em] text-center py-2 px-4">
        Complimentary shipping on orders above ₹1,999 · Designed &amp; Tailored in Our Own Facility
      </div>

      {/* Sticky Minimal Navigation Header */}
      <header className="sticky top-0 z-40 border-b border-mira-border bg-mira-canvas/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 sm:px-10">
          {/* Mobile Menu Trigger + Desktop Left Nav */}
          <div className="flex items-center gap-6">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 text-mira-ink-primary"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <nav className="hidden lg:flex items-center gap-7 text-xs uppercase tracking-[0.12em] font-medium">
              <Link href="/women" className="hover:text-mira-bronze transition-colors">
                Women
              </Link>
              <Link href="/men" className="hover:text-mira-bronze transition-colors">
                Men
              </Link>
              <Link href="/new-in" className="hover:text-mira-bronze transition-colors">
                New In
              </Link>
              <Link href="/collections" className="hover:text-mira-bronze transition-colors">
                Collections
              </Link>
              <Link href="/about" className="hover:text-mira-bronze transition-colors">
                The Atelier
              </Link>
            </nav>
          </div>

          {/* Centered Brand Mark */}
          <Link
            href="/"
            className="font-serif text-2xl sm:text-3xl tracking-[0.26em] uppercase font-medium text-mira-ink-primary"
          >
            M I R A
          </Link>

          {/* Right Utility Icons */}
          <div className="flex items-center gap-4 sm:gap-5">
            <button
              onClick={() => setSearchOpen((prev) => !prev)}
              className="flex items-center gap-1.5 text-xs uppercase tracking-wider hover:text-mira-bronze"
              aria-label="Search products"
            >
              <Search className="h-4 w-4" />
              <span className="hidden md:inline">Search</span>
            </button>

            <Link
              href="/account/wishlist"
              className="hidden sm:flex items-center gap-1 text-xs uppercase tracking-wider hover:text-mira-bronze"
              aria-label="Wishlist"
            >
              <Heart className="h-4 w-4" />
            </Link>

            <Link
              href="/account"
              className="flex items-center gap-1.5 text-xs uppercase tracking-wider hover:text-mira-bronze"
              aria-label="Account"
            >
              <User className="h-4 w-4" />
              <span className="hidden md:inline">Account</span>
            </Link>

            <button
              onClick={openDrawer}
              className="flex items-center gap-1.5 text-xs uppercase tracking-wider font-medium hover:text-mira-bronze"
              aria-label="Shopping Bag"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="tabular-nums">Bag ({cart?.itemCount ?? 0})</span>
            </button>
          </div>
        </div>

        {/* Expandable Search Bar */}
        {searchOpen && (
          <div className="border-t border-mira-border bg-white px-4 sm:px-10 py-3">
            <form
              onSubmit={handleSearchSubmit}
              className="mx-auto flex max-w-2xl items-center gap-3"
            >
              <Search className="h-4 w-4 text-mira-ink-muted shrink-0" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search linen shirts, pleated trousers, cotton tees..."
                className="w-full bg-transparent text-sm text-mira-ink-primary placeholder:text-mira-ink-muted focus:outline-none"
              />
              <button
                type="submit"
                className="text-xs uppercase tracking-widest font-medium px-3 py-1.5 bg-mira-ink-primary text-mira-canvas"
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="p-1 text-mira-ink-muted hover:text-mira-ink-primary"
              >
                <X className="h-4 w-4" />
              </button>
            </form>
          </div>
        )}
      </header>

      {/* Mobile Navigation Drawer with Accordion Category Exploration */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col bg-mira-canvas border-r border-mira-border">
            <div className="flex items-center justify-between border-b border-mira-border px-5 py-4 bg-white">
              <span className="font-serif text-xl tracking-[0.22em] uppercase">
                M I R A
              </span>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-1 text-mira-ink-secondary"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-mira-border px-5 py-2">
              {[
                {
                  key: "women",
                  label: "Women",
                  href: "/women",
                  links: [
                    { label: "All Women", href: "/women" },
                    { label: "Tops & Tees", href: "/women?category=t-shirts-polos" },
                    { label: "Shirts", href: "/women?category=shirts" },
                    { label: "Dresses", href: "/women?category=dresses" },
                    { label: "Co-ords & Outerwear", href: "/women?category=coords-outerwear" },
                  ],
                },
                {
                  key: "men",
                  label: "Men",
                  href: "/men",
                  links: [
                    { label: "All Men", href: "/men" },
                    { label: "T-Shirts & Polos", href: "/men?category=t-shirts-polos" },
                    { label: "Shirts", href: "/men?category=shirts" },
                    { label: "Trousers", href: "/men?category=trousers" },
                    { label: "Jackets & Overshirts", href: "/men?category=coords-outerwear" },
                  ],
                },
              ].map((sec) => {
                const isExp = expandedMobileSection === sec.key;
                return (
                  <div key={sec.key} className="py-3">
                    <button
                      onClick={() => setExpandedMobileSection(isExp ? null : sec.key)}
                      className="flex w-full items-center justify-between text-xs uppercase tracking-[0.12em] font-semibold py-1"
                    >
                      <span>{sec.label}</span>
                      {isExp ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                    </button>
                    {isExp && (
                      <div className="mt-2 flex flex-col gap-2 pl-3">
                        {sec.links.map((l) => (
                          <Link
                            key={l.href}
                            href={l.href}
                            onClick={() => setMobileMenuOpen(false)}
                            className="text-sm text-mira-ink-secondary hover:text-mira-ink-primary py-0.5"
                          >
                            {l.label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              <Link
                href="/new-in"
                onClick={() => setMobileMenuOpen(false)}
                className="block py-3.5 text-xs uppercase tracking-[0.12em] font-semibold"
              >
                New In
              </Link>
              <Link
                href="/collections"
                onClick={() => setMobileMenuOpen(false)}
                className="block py-3.5 text-xs uppercase tracking-[0.12em] font-semibold"
              >
                Collections &amp; Edits
              </Link>
              <Link
                href="/about"
                onClick={() => setMobileMenuOpen(false)}
                className="block py-3.5 text-xs uppercase tracking-[0.12em] font-semibold"
              >
                The Atelier
              </Link>
              <Link
                href="/account"
                onClick={() => setMobileMenuOpen(false)}
                className="block py-3.5 text-xs uppercase tracking-[0.12em] font-semibold"
              >
                My Account &amp; Orders
              </Link>
              <Link
                href="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="block py-3.5 text-xs uppercase tracking-[0.12em] text-mira-bronze font-semibold"
              >
                Admin Portal
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* 4-Column Editorial Footer */}
      <footer className="border-t border-mira-border bg-mira-surface text-mira-ink-primary">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-10 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <h3 className="text-[11px] uppercase tracking-[0.14em] font-semibold mb-4">
              Shop
            </h3>
            <ul className="space-y-2.5 text-xs text-mira-ink-secondary">
              <li><Link href="/women" className="hover:text-mira-ink-primary">Women&apos;s Collection</Link></li>
              <li><Link href="/men" className="hover:text-mira-ink-primary">Men&apos;s Collection</Link></li>
              <li><Link href="/collections/everyday-essentials" className="hover:text-mira-ink-primary">Everyday Essentials (₹790+)</Link></li>
              <li><Link href="/collections/monsoon-linen-edit" className="hover:text-mira-ink-primary">Monsoon Linen Edit</Link></li>
              <li><Link href="/collections/atelier-capsule" className="hover:text-mira-ink-primary">Atelier Capsule</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-[11px] uppercase tracking-[0.14em] font-semibold mb-4">
              Client Care
            </h3>
            <ul className="space-y-2.5 text-xs text-mira-ink-secondary">
              <li><Link href="/account/orders" className="hover:text-mira-ink-primary">Track Your Order</Link></li>
              <li><Link href="/policies/shipping" className="hover:text-mira-ink-primary">Shipping &amp; GST Info</Link></li>
              <li><Link href="/policies/returns" className="hover:text-mira-ink-primary">7-Day Returns &amp; Exchanges</Link></li>
              <li><Link href="/policies/privacy" className="hover:text-mira-ink-primary">Privacy Policy</Link></li>
              <li><Link href="/policies/terms" className="hover:text-mira-ink-primary">Terms of Service</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-[11px] uppercase tracking-[0.14em] font-semibold mb-4">
              The Atelier
            </h3>
            <ul className="space-y-2.5 text-xs text-mira-ink-secondary">
              <li><Link href="/about" className="hover:text-mira-ink-primary">Own-Facility Craft &amp; QC</Link></li>
              <li><Link href="/admin" className="hover:text-mira-ink-primary">MIRA Operations Portal</Link></li>
              <li className="text-mira-ink-muted pt-1">
                Okhla Phase III, New Delhi 110020
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-[11px] uppercase tracking-[0.14em] font-semibold mb-4">
              Quiet Luxury, Honest Tailoring
            </h3>
            <p className="text-xs text-mira-ink-secondary leading-relaxed mb-4">
              Every MIRA garment is pattern-graded for Indian proportions, inspected against finished-garment tolerances, and dispatched directly from our New Delhi facility.
            </p>
            <p className="text-[11px] uppercase tracking-widest text-mira-ink-muted">
              100% Manufacturer-Owned D2C
            </p>
          </div>
        </div>
        <div className="border-t border-mira-border px-4 sm:px-10 py-5 text-[11px] text-mira-ink-muted flex flex-col sm:flex-row justify-between items-center gap-2 max-w-[1440px] mx-auto">
          <span>© {new Date().getFullYear()} MIRA Apparel Private Limited. All rights reserved.</span>
          <span>Prices inclusive of GST · Indian-Market Finished Sizing (cm / in)</span>
        </div>
      </footer>

      <CartDrawer />
    </div>
  );
}
