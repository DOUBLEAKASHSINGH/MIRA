"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal, X } from "lucide-react";
import type { StorefrontProductCard } from "@/services/catalogue.service";
import { ProductCard } from "./ProductCard";
import { Button } from "@/components/ui/button";
import { paiseToRupeesString, rupeesToPaiseBigInt } from "@/lib/money";
import { MIRA_PRICING_TIERS } from "@/lib/pricing/tiers";

interface FilterOption {
  name: string;
  slug: string;
}

const SIZE_OPTIONS = ["XS", "S", "M", "L", "XL", "28", "30", "32", "34", "36"];
const FIT_OPTIONS = ["REGULAR", "SLIM", "RELAXED", "OVERSIZED"];
const COLOUR_OPTIONS = [
  { name: "Warm Oat", hex: "#DFD7CA" },
  { name: "Chalk White", hex: "#F4F1EA" },
  { name: "Charcoal", hex: "#2A2927" },
  { name: "Ink Black", hex: "#181816" },
  { name: "Stone Olive", hex: "#6B6E58" },
  { name: "Sandstone", hex: "#CBBFA8" },
  { name: "Bronze Clay", hex: "#8C5E3C" },
  { name: "Espresso", hex: "#3D2E27" },
];
const PRICE_TIERS = [
  { label: "All Prices", min: "", max: "" },
  {
    label: MIRA_PRICING_TIERS[0].filterLabel,
    min: MIRA_PRICING_TIERS[0].minPaise.toString(),
    max: MIRA_PRICING_TIERS[0].maxPaise.toString(),
  },
  { label: "₹1,000 – ₹2,500", min: "100000", max: "250000" },
  {
    label: MIRA_PRICING_TIERS[1].filterLabel,
    min: MIRA_PRICING_TIERS[1].minPaise.toString(),
    max: MIRA_PRICING_TIERS[1].maxPaise.toString(),
  },
  {
    label: MIRA_PRICING_TIERS[2].filterLabel,
    min: MIRA_PRICING_TIERS[2].minPaise.toString(),
    max: MIRA_PRICING_TIERS[2].maxPaise.toString(),
  },
];

export function PlpBrowser({
  title,
  subtitle,
  products,
  totalCount,
  page,
  totalPages,
  categories,
  dbConfigured,
}: {
  title: string;
  subtitle: string;
  products: StorefrontProductCard[];
  totalCount: number;
  page: number;
  totalPages: number;
  categories: FilterOption[];
  dbConfigured: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);

  const activeCategory = searchParams.get("category") || "";
  const activeSize = searchParams.get("size") || "";
  const activeColour = searchParams.get("colour") || "";
  const activeFit = searchParams.get("fit") || "";
  const activeSort = searchParams.get("sort") || "featured";
  const activeInStock = searchParams.get("inStockOnly") === "true";
  const activeMinPrice = searchParams.get("minPrice") || "";
  const activeMaxPrice = searchParams.get("maxPrice") || "";

  const [customMinRupees, setCustomMinRupees] = useState(
    activeMinPrice ? paiseToRupeesString(activeMinPrice, 0) : ""
  );
  const [customMaxRupees, setCustomMaxRupees] = useState(
    activeMaxPrice ? paiseToRupeesString(activeMaxPrice, 0) : ""
  );

  function updateQuery(updates: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (!v) params.delete(k);
      else params.set(k, v);
    }
    if (!("page" in updates)) {
      params.delete("page");
    }
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  function clearFilters() {
    router.push(pathname);
  }

  const hasFilters = Boolean(
    activeCategory ||
      activeSize ||
      activeColour ||
      activeFit ||
      activeInStock ||
      activeMinPrice ||
      activeMaxPrice
  );

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-10 py-10">
      {/* Header Banner */}
      <div className="border-b border-mira-border pb-6">
        <h1 className="font-serif text-3xl sm:text-5xl font-normal tracking-tight text-mira-ink-primary">
          {title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-mira-ink-secondary">{subtitle}</p>
      </div>

      {/* Category Quick Tabs */}
      {categories.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto py-4 border-b border-mira-border">
          <button
            onClick={() => updateQuery({ category: null })}
            className={`shrink-0 px-3.5 py-1.5 text-xs uppercase tracking-widest border transition-colors ${
              !activeCategory
                ? "bg-mira-ink-primary text-mira-canvas border-mira-ink-primary"
                : "bg-white text-mira-ink-primary border-mira-border hover:border-mira-ink-primary"
            }`}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat.slug}
              onClick={() => updateQuery({ category: cat.slug })}
              className={`shrink-0 px-3.5 py-1.5 text-xs uppercase tracking-widest border transition-colors ${
                activeCategory === cat.slug
                  ? "bg-mira-ink-primary text-mira-canvas border-mira-ink-primary"
                  : "bg-white text-mira-ink-primary border-mira-border hover:border-mira-ink-primary"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      )}

      {/* Filter & Sort Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 py-4 border-b border-mira-border">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setFiltersOpen((p) => !p)}
            className="gap-2"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filters {hasFilters ? "(Active)" : ""}
          </Button>
          {hasFilters && (
            <button
              onClick={clearFilters}
              className="inline-flex items-center gap-1 text-xs text-mira-ink-secondary hover:text-mira-ink-primary underline"
            >
              <X className="h-3 w-3" /> Clear all
            </button>
          )}
          <span className="text-xs text-mira-ink-muted tabular-nums">
            {totalCount} {totalCount === 1 ? "Style" : "Styles"}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="plp-sort"
            className="text-xs uppercase tracking-wider text-mira-ink-secondary"
          >
            Sort:
          </label>
          <select
            id="plp-sort"
            value={activeSort}
            onChange={(e) => updateQuery({ sort: e.target.value })}
            className="border border-mira-border bg-white px-3 py-1.5 text-xs text-mira-ink-primary focus:border-mira-ink-primary focus:outline-none"
          >
            <option value="featured">Featured</option>
            <option value="newest">Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Expandable Facet Panel */}
      {filtersOpen && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 border-b border-mira-border bg-white p-6">
          <div>
            <p className="text-[11px] uppercase tracking-widest font-semibold mb-2.5">
              Size
            </p>
            <div className="flex flex-wrap gap-1.5">
              {SIZE_OPTIONS.map((sz) => {
                const selected = activeSize.split(",").includes(sz);
                return (
                  <button
                    key={sz}
                    onClick={() => updateQuery({ size: selected ? null : sz })}
                    className={`px-2.5 py-1 text-xs border ${
                      selected
                        ? "bg-mira-ink-primary text-mira-canvas border-mira-ink-primary"
                        : "border-mira-border hover:border-mira-ink-primary"
                    }`}
                  >
                    {sz}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-[11px] uppercase tracking-widest font-semibold mb-2.5">
              Colour
            </p>
            <div className="flex flex-wrap gap-1.5">
              {COLOUR_OPTIONS.map((col) => {
                const selected = activeColour.split(",").includes(col.name);
                return (
                  <button
                    key={col.name}
                    onClick={() => updateQuery({ colour: selected ? null : col.name })}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs border ${
                      selected
                        ? "bg-mira-ink-primary text-mira-canvas border-mira-ink-primary"
                        : "border-mira-border hover:border-mira-ink-primary"
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-mira-ink-muted/50"
                      style={{ backgroundColor: col.hex }}
                    />
                    {col.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-[11px] uppercase tracking-widest font-semibold mb-2.5">
              Silhouette / Fit
            </p>
            <div className="flex flex-wrap gap-1.5">
              {FIT_OPTIONS.map((fit) => {
                const selected = activeFit === fit;
                return (
                  <button
                    key={fit}
                    onClick={() => updateQuery({ fit: selected ? null : fit })}
                    className={`px-2.5 py-1 text-xs border uppercase ${
                      selected
                        ? "bg-mira-ink-primary text-mira-canvas border-mira-ink-primary"
                        : "border-mira-border hover:border-mira-ink-primary"
                    }`}
                  >
                    {fit}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-[11px] uppercase tracking-widest font-semibold mb-2.5">
              Price Range
            </p>
            <div className="space-y-1.5">
              {PRICE_TIERS.map((tier) => {
                const isSelected =
                  activeMinPrice === tier.min && activeMaxPrice === tier.max;
                return (
                  <button
                    key={tier.label}
                    onClick={() => {
                      setCustomMinRupees(
                        tier.min ? paiseToRupeesString(tier.min, 0) : ""
                      );
                      setCustomMaxRupees(
                        tier.max ? paiseToRupeesString(tier.max, 0) : ""
                      );
                      updateQuery({
                        minPrice: tier.min || null,
                        maxPrice: tier.max || null,
                      });
                    }}
                    className={`block text-left text-xs ${
                      isSelected
                        ? "font-semibold text-mira-ink-primary underline"
                        : "text-mira-ink-secondary hover:text-mira-ink-primary"
                    }`}
                  >
                    {tier.label}
                  </button>
                );
              })}
              <div className="pt-2 flex items-center gap-1.5">
                <input
                  type="number"
                  placeholder="Min ₹"
                  value={customMinRupees}
                  onChange={(e) => setCustomMinRupees(e.target.value)}
                  className="w-20 border border-mira-border px-2 py-1 text-xs tabular-nums"
                />
                <span className="text-xs text-mira-ink-muted">–</span>
                <input
                  type="number"
                  placeholder="Max ₹"
                  value={customMaxRupees}
                  onChange={(e) => setCustomMaxRupees(e.target.value)}
                  className="w-20 border border-mira-border px-2 py-1 text-xs tabular-nums"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateQuery({
                      minPrice: customMinRupees
                        ? rupeesToPaiseBigInt(customMinRupees).toString()
                        : null,
                      maxPrice: customMaxRupees
                        ? rupeesToPaiseBigInt(customMaxRupees).toString()
                        : null,
                    })
                  }
                  className="px-2 py-1 text-[11px] border border-mira-ink-primary bg-mira-ink-primary text-mira-canvas"
                >
                  Go
                </button>
              </div>
            </div>
          </div>

          <div>
            <p className="text-[11px] uppercase tracking-widest font-semibold mb-2.5">
              Availability
            </p>
            <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={activeInStock}
                onChange={(e) =>
                  updateQuery({ inStockOnly: e.target.checked ? "true" : null })
                }
                className="h-4 w-4 accent-mira-ink-primary"
              />
              In-Stock Styles Only
            </label>
          </div>
        </div>
      )}

      {/* Database Setup Prompt if DATABASE_URL isn't configured yet */}
      {!dbConfigured ? (
        <div className="my-12 border border-mira-border bg-white p-8 text-center">
          <p className="font-serif text-2xl text-mira-ink-primary">
            Database Connection Required for Live Catalogue
          </p>
          <p className="mt-2 text-xs text-mira-ink-secondary max-w-lg mx-auto leading-relaxed">
            MIRA renders 100% of products dynamically from PostgreSQL with zero hardcoded products. Configure{" "}
            <code className="bg-mira-surface px-1.5 py-0.5">.env</code> with{" "}
            <code className="bg-mira-surface px-1.5 py-0.5">DATABASE_URL</code> and run{" "}
            <code className="bg-mira-surface px-1.5 py-0.5">npx prisma db push && npm run db:seed</code>{" "}
            to populate all 20 launch styles.
          </p>
        </div>
      ) : products.length === 0 ? (
        <div className="my-16 text-center space-y-3">
          <p className="font-serif text-2xl text-mira-ink-primary">
            No garments match the current filters
          </p>
          <Button variant="outline" onClick={clearFilters}>
            Reset Filters
          </Button>
        </div>
      ) : (
        <>
          <div className="mt-8 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-10 sm:gap-x-6">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-12 flex items-center justify-center gap-2">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  onClick={() => updateQuery({ page: String(p) })}
                  className={`h-9 w-9 text-xs border tabular-nums ${
                    p === page
                      ? "bg-mira-ink-primary text-mira-canvas border-mira-ink-primary"
                      : "bg-white text-mira-ink-primary border-mira-border hover:border-mira-ink-primary"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
