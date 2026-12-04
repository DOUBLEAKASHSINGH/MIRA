import Link from "next/link";
import { Plus, ExternalLink } from "lucide-react";
import { Prisma, ProductStatus } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { formatPaiseToINR } from "@/lib/utils";
import { paiseToRupeesNumber, toSafePaiseNumber } from "@/lib/money";
import { classifyPricingTier } from "@/lib/pricing/tiers";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AdminProductQuickActions } from "@/components/admin/AdminProductQuickActions";

const STATUS_FILTERS: ProductStatus[] = ["ACTIVE", "DRAFT", "ARCHIVED"];

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const sp = await searchParams;
  const activeStatus = sp.status?.toUpperCase() as ProductStatus | undefined;
  const q = sp.q?.trim() || "";

  const where: Prisma.ProductWhereInput = {};
  if (activeStatus && STATUS_FILTERS.includes(activeStatus)) {
    where.status = activeStatus;
  }
  if (q) {
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { slug: { contains: q, mode: "insensitive" } },
      { variants: { some: { skuCode: { contains: q, mode: "insensitive" } } } },
    ];
  }

  const products = process.env.DATABASE_URL
    ? await prisma.product.findMany({
        where,
        orderBy: { updatedAt: "desc" },
        include: {
          category: { select: { name: true } },
          images: {
            orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
            take: 1,
          },
          variants: {
            include: {
              inventories: {
                select: { onHandQty: true, reservedQty: true, heldQty: true },
              },
            },
          },
        },
      })
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-mira-border pb-4">
        <div>
          <h1 className="font-serif text-3xl">Catalogue &amp; Products</h1>
          <p className="text-xs text-mira-ink-secondary">
            100% portal-managed products. Publishing updates the live storefront immediately with zero code changes.
          </p>
        </div>
        <Link href="/admin/products/new">
          <Button size="sm" className="gap-1.5">
            <Plus className="h-3.5 w-3.5" /> New Garment
          </Button>
        </Link>
      </div>

      {/* Search & Status Filters */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1.5">
          <Link
            href="/admin/products"
            className={`px-3 py-1.5 text-[11px] uppercase tracking-wider border ${
              !activeStatus
                ? "bg-mira-ink-primary text-mira-canvas border-mira-ink-primary"
                : "bg-white border-mira-border"
            }`}
          >
            All ({products.length})
          </Link>
          {STATUS_FILTERS.map((st) => (
            <Link
              key={st}
              href={`/admin/products?status=${st}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
              className={`px-3 py-1.5 text-[11px] uppercase tracking-wider border ${
                activeStatus === st
                  ? "bg-mira-ink-primary text-mira-canvas border-mira-ink-primary"
                  : "bg-white border-mira-border"
              }`}
            >
              {st}
            </Link>
          ))}
        </div>

        <form method="GET" action="/admin/products" className="flex gap-2">
          {activeStatus && <input type="hidden" name="status" value={activeStatus} />}
          <input
            type="text"
            name="q"
            defaultValue={q}
            placeholder="Search name, slug, or SKU..."
            className="border border-mira-border bg-white px-3 py-1.5 text-xs w-56"
          />
          <button
            type="submit"
            className="bg-mira-ink-primary text-mira-canvas px-3.5 py-1.5 text-xs uppercase tracking-widest"
          >
            Search
          </button>
        </form>
      </div>

      <div className="border border-mira-border bg-white overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-mira-surface border-b border-mira-border uppercase tracking-wider text-[11px]">
            <tr>
              <th className="p-3.5">Garment</th>
              <th className="p-3.5">Category / Line</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5">SKUs / Stock</th>
              <th className="p-3.5">Current Price</th>
              <th className="p-3.5">Quick Edit (₹ / Stock)</th>
              <th className="p-3.5">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-mira-border">
            {products.map((p) => {
              const totalStock = p.variants.reduce(
                (acc, v) =>
                  acc +
                  v.inventories.reduce(
                    (s, inv) => s + Math.max(0, inv.onHandQty - inv.reservedQty - inv.heldQty),
                    0
                  ),
                0
              );
              const minPrice = p.variants[0]?.sellingPricePaise
                ? toSafePaiseNumber(p.variants[0].sellingPricePaise)
                : 0;
              return (
                <tr key={p.id} className="hover:bg-mira-canvas/50">
                  <td className="p-3.5 flex items-center gap-3">
                    <div className="h-12 w-9 bg-mira-surface border border-mira-border shrink-0 overflow-hidden">
                      {p.images[0] && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={p.images[0].secureUrl || p.images[0].url}
                          alt={p.name}
                          className="h-full w-full object-cover"
                        />
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-mira-ink-primary">{p.name}</p>
                      <p className="text-[11px] text-mira-ink-muted">/{p.slug}</p>
                    </div>
                  </td>
                  <td className="p-3.5 text-mira-ink-secondary">
                    {p.category.name} · {p.gender}
                  </td>
                  <td className="p-3.5">
                    <Badge
                      variant={
                        p.status === "ACTIVE"
                          ? "success"
                          : p.status === "ARCHIVED"
                          ? "destructive"
                          : "warning"
                      }
                    >
                      {p.status}
                    </Badge>
                  </td>
                  <td className="p-3.5 tabular-nums">
                    {p.variants.length} SKUs · <strong>{totalStock}</strong> units
                  </td>
                  <td className="p-3.5 tabular-nums">
                    {minPrice > 0 ? (
                      <div>
                        <div>{formatPaiseToINR(minPrice)}</div>
                        <div className="text-[10px] text-mira-bronze">
                          {classifyPricingTier(minPrice).shortLabel}
                        </div>
                      </div>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="p-3.5">
                    <AdminProductQuickActions
                      productId={p.id}
                      initialPriceRupees={paiseToRupeesNumber(minPrice, 0)}
                      status={p.status}
                    />
                  </td>
                  <td className="p-3.5">
                    <div className="flex items-center gap-3">
                      <Link
                        href={`/admin/products/${p.id}/edit`}
                        className="underline font-medium"
                      >
                        Full Edit
                      </Link>
                      <a
                        href={`/products/${p.slug}${p.status !== "ACTIVE" ? "?preview=1" : ""}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-mira-bronze hover:underline"
                      >
                        View <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
