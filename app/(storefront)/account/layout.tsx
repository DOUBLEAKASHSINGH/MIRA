import Link from "next/link";
import { requirePageUser } from "@/lib/auth/rbac";
import { SignOutButton } from "@/components/storefront/SignOutButton";

export const dynamic = "force-dynamic";

export default async function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requirePageUser();

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-10 py-10">
      <div className="border-b border-mira-border pb-6 mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-[11px] uppercase tracking-[0.16em] text-mira-bronze">
            Client Account
          </span>
          <h1 className="mt-1 font-serif text-3xl sm:text-4xl">
            Welcome, {user.name || user.email}
          </h1>
        </div>
        <SignOutButton />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <aside className="lg:col-span-3 space-y-1 border-b lg:border-b-0 lg:border-r border-mira-border pb-4 lg:pb-0 lg:pr-6">
          {[
            { label: "Overview", href: "/account" },
            { label: "Order History & Tracking", href: "/account/orders" },
            { label: "Saved Indian Addresses", href: "/account/addresses" },
            { label: "Wishlist", href: "/account/wishlist" },
            { label: "Profile & Security", href: "/account/profile" },
          ].map((nav) => (
            <Link
              key={nav.href}
              href={nav.href}
              className="block py-2.5 px-3 text-xs uppercase tracking-widest text-mira-ink-secondary hover:bg-white hover:text-mira-ink-primary transition-colors"
            >
              {nav.label}
            </Link>
          ))}
        </aside>
        <div className="lg:col-span-9">{children}</div>
      </div>
    </div>
  );
}
