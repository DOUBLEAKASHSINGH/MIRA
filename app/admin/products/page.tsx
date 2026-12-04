import Link from "next/link";
import { Plus, ExternalLink } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { formatPaiseToINR } from "@/lib/utils";
import { toSafePaiseNumber } from "@/lib/money";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default async function AdminProductsPage() {
  const products = process.env.DATABASE_URL
    ? await prisma.product.findMany({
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

      <div className="border border-mira-border bg-white overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-mira-surface border-b border-mira-border uppercase tracking-wider text-[11px]">
            <tr>
              <th className="p-3.5">Garment</th>
              <th className="p-3.5">Category / Line</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5">SKUs</th>
              <th className="p-3.5">Price</th>
              <th className="p-3.5">Sellable Stock</th>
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
                  <td className="p-3.5 tabular-nums">{p.variants.length} SKUs</td>
                  <td className="p-3.5 tabular-nums">
                    {minPrice > 0 ? formatPaiseToINR(minPrice) : "—"}
                  </td>
                  <td className="p-3.5 tabular-nums font-medium">{totalStock}</td>
                  <td className="p-3.5">
                    <div className="flex items-center gap-3">
                      <Link
                        href={`/admin/products/${p.id}/edit`}
                        className="underline font-medium"
                      >
                        Edit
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
