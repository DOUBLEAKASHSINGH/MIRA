import Link from "next/link";
import { ArrowRight, CheckCircle2, Ruler, ShieldCheck } from "lucide-react";
import {
  getCachedActiveCategories,
  getCachedActiveCollections,
  getCachedFeaturedProducts,
} from "@/services/catalogue.service";
import { ProductCard } from "@/components/storefront/ProductCard";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [featuredResult, collections, categories] = await Promise.all([
    getCachedFeaturedProducts(),
    getCachedActiveCollections(),
    getCachedActiveCategories(),
  ]);

  return (
    <div>
      {/* 1. Editorial Hero */}
      <section className="relative border-b border-mira-border bg-mira-ink-primary text-mira-canvas overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-45"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1800&q=80')",
          }}
        />
        <div className="relative mx-auto max-w-[1440px] px-4 sm:px-10 py-24 sm:py-36 flex flex-col items-center text-center">
          <span className="text-[11px] uppercase tracking-[0.22em] text-mira-canvas/80 mb-4">
            Manufacturer-Owned Indian D2C · New Delhi Atelier
          </span>
          <h1 className="font-serif text-4xl sm:text-6xl lg:text-7xl font-normal tracking-tight max-w-4xl leading-[1.06]">
            Contemporary tailoring for everyday wear.
          </h1>
          <p className="mt-5 max-w-xl text-sm sm:text-base text-mira-canvas/85 leading-relaxed">
            Refined cuts crafted in breathable Indian cottons, European flax, and tailored weaves — starting at ₹790.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link href="/women">
              <Button className="bg-mira-canvas text-mira-ink-primary hover:bg-white">
                Shop Women
              </Button>
            </Link>
            <Link href="/men">
              <Button
                variant="outline"
                className="border-mira-canvas text-mira-canvas hover:bg-white/10"
              >
                Shop Men
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* 2. Dual Capsule Split */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-10 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Link
            href="/women"
            className="group relative aspect-[4/5] overflow-hidden border border-mira-border bg-mira-surface"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=1000&q=80"
              alt="Women's Everyday Tailoring"
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
            <div className="absolute bottom-8 left-8 right-8 text-white">
              <p className="text-[11px] uppercase tracking-[0.18em] text-white/80">
                Women&apos;s Edit
              </p>
              <h2 className="mt-1 font-serif text-3xl sm:text-4xl">
                Women&apos;s Everyday Tailoring
              </h2>
              <p className="mt-2 inline-flex items-center gap-2 text-xs uppercase tracking-widest">
                Starting at ₹790 <ArrowRight className="h-3.5 w-3.5" />
              </p>
            </div>
          </Link>

          <Link
            href="/men"
            className="group relative aspect-[4/5] overflow-hidden border border-mira-border bg-mira-surface"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1000&q=80"
              alt="Men's Relaxed Separates"
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
            <div className="absolute bottom-8 left-8 right-8 text-white">
              <p className="text-[11px] uppercase tracking-[0.18em] text-white/80">
                Men&apos;s Edit
              </p>
              <h2 className="mt-1 font-serif text-3xl sm:text-4xl">
                Men&apos;s Relaxed Separates
              </h2>
              <p className="mt-2 inline-flex items-center gap-2 text-xs uppercase tracking-widest">
                Starting at ₹790 <ArrowRight className="h-3.5 w-3.5" />
              </p>
            </div>
          </Link>
        </div>
      </section>

      {/* 3. Accessible Tiered Pricing Spectrum Strip */}
      <section className="border-y border-mira-border bg-white">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-10 py-10 grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link
            href="/new-in?minPrice=79000&maxPrice=189000"
            className="border border-mira-border p-6 hover:border-mira-ink-primary transition-colors"
          >
            <span className="text-[11px] uppercase tracking-widest text-mira-bronze">
              Tier 01 · ₹790 – ₹1,890
            </span>
            <h3 className="mt-2 font-serif text-2xl">Accessible Essentials</h3>
            <p className="mt-1.5 text-xs text-mira-ink-secondary">
              Combed cotton tees, micro-rib tanks &amp; breathable everyday knit polos.
            </p>
          </Link>

          <Link
            href="/new-in?minPrice=199000&maxPrice=349000"
            className="border border-mira-border p-6 hover:border-mira-ink-primary transition-colors"
          >
            <span className="text-[11px] uppercase tracking-widest text-mira-bronze">
              Tier 02 · ₹1,990 – ₹3,490
            </span>
            <h3 className="mt-2 font-serif text-2xl">Core Contemporary</h3>
            <p className="mt-1.5 text-xs text-mira-ink-secondary">
              Giza poplin shirts, European linen chinos, wide pleat trousers &amp; midi dresses.
            </p>
          </Link>

          <Link
            href="/new-in?minPrice=349000&maxPrice=549000"
            className="border border-mira-border p-6 hover:border-mira-ink-primary transition-colors"
          >
            <span className="text-[11px] uppercase tracking-widest text-mira-bronze">
              Tier 03 · ₹3,490 – ₹5,490
            </span>
            <h3 className="mt-2 font-serif text-2xl">Elevated Atelier Capsule</h3>
            <p className="mt-1.5 text-xs text-mira-ink-secondary">
              Structured blazers, heavy twill overshirts, trench coats &amp; artisan co-ord sets.
            </p>
          </Link>
        </div>
      </section>

      {/* 4. Shop by Category (DB-Driven) */}
      {categories.length > 0 && (
        <section className="mx-auto max-w-[1440px] px-4 sm:px-10 pt-14">
          <div className="flex items-end justify-between border-b border-mira-border pb-4 mb-6">
            <div>
              <span className="text-[11px] uppercase tracking-[0.16em] text-mira-bronze">
                Garment Architecture
              </span>
              <h2 className="mt-1 font-serif text-3xl">Shop by Category</h2>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/categories/${cat.slug}`}
                className="group border border-mira-border bg-white p-5 hover:border-mira-ink-primary transition-colors flex flex-col justify-between"
              >
                <div>
                  <h3 className="font-serif text-xl group-hover:underline">{cat.name}</h3>
                  {cat.description && (
                    <p className="mt-1.5 text-xs text-mira-ink-secondary line-clamp-2">
                      {cat.description}
                    </p>
                  )}
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-[11px] uppercase tracking-widest text-mira-bronze">
                  Explore <ArrowRight className="h-3 w-3" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 5. Curated Arrivals (100% DB-Driven) */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-10 py-16">
        <div className="flex items-end justify-between border-b border-mira-border pb-4 mb-8">
          <div>
            <span className="text-[11px] uppercase tracking-[0.16em] text-mira-bronze">
              Fresh from Our Facility
            </span>
            <h2 className="mt-1 font-serif text-3xl sm:text-4xl">
              Curated Arrivals
            </h2>
          </div>
          <Link
            href="/new-in"
            className="inline-flex items-center gap-1.5 text-xs uppercase tracking-widest hover:text-mira-bronze"
          >
            View All <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {!featuredResult.dbConfigured ? (
          <div className="border border-mira-border bg-white p-8 text-center">
            <p className="font-serif text-2xl">
              Live Catalogue Ready for PostgreSQL Connection
            </p>
            <p className="mt-2 text-xs text-mira-ink-secondary max-w-xl mx-auto">
              Storefront products render 100% dynamically from PostgreSQL. Configure{" "}
              <code className="bg-mira-surface px-1.5 py-0.5">DATABASE_URL</code> in{" "}
              <code className="bg-mira-surface px-1.5 py-0.5">.env</code> and run{" "}
              <code className="bg-mira-surface px-1.5 py-0.5">npx prisma db push && npm run db:seed</code>{" "}
              or publish new garments via the <Link href="/admin" className="underline">Admin Portal</Link>.
            </p>
          </div>
        ) : featuredResult.products.length === 0 ? (
          <div className="border border-mira-border bg-white p-8 text-center text-xs text-mira-ink-secondary">
            No active products published yet. Publish your first garment in{" "}
            <Link href="/admin/products/new" className="underline font-medium">
              Admin Portal
            </Link>
            .
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-10 sm:gap-x-6">
            {featuredResult.products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>

      {/* 5. Seasonal Capsule Edits */}
      {collections.length > 0 && (
        <section className="border-t border-mira-border bg-mira-surface">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-10 py-16">
            <h2 className="font-serif text-3xl mb-8">Seasonal Edits</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {collections.map((c) => (
                <Link
                  key={c.id}
                  href={`/collections/${c.slug}`}
                  className="group border border-mira-border bg-white overflow-hidden"
                >
                  <div className="aspect-[4/3] bg-mira-surface overflow-hidden">
                    {c.heroImageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={c.heroImageUrl}
                        alt={c.name}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    )}
                  </div>
                  <div className="p-5">
                    <h3 className="font-serif text-xl">{c.name}</h3>
                    {c.description && (
                      <p className="mt-1 text-xs text-mira-ink-secondary line-clamp-2">
                        {c.description}
                      </p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 6. Our Atelier & Own-Facility Craft */}
      <section className="border-t border-mira-border bg-white">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-10 py-16 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-2">
            <CheckCircle2 className="h-5 w-5 text-mira-bronze" />
            <h3 className="font-serif text-xl">Zero Middlemen Markup</h3>
            <p className="text-xs text-mira-ink-secondary leading-relaxed">
              Patterned, cut, stitched, and inspected directly inside MIRA&apos;s own New Delhi facility — bringing atelier tailoring to accessible Indian pricing.
            </p>
          </div>
          <div className="space-y-2">
            <Ruler className="h-5 w-5 text-mira-bronze" />
            <h3 className="font-serif text-xl">Finished-Garment Sizing</h3>
            <p className="text-xs text-mira-ink-secondary leading-relaxed">
              Every style carries exact flat-laid garment measurements in centimetres and inches, calibrated for Indian proportions.
            </p>
          </div>
          <div className="space-y-2">
            <ShieldCheck className="h-5 w-5 text-mira-bronze" />
            <h3 className="font-serif text-xl">Strict QC Tolerance Gate</h3>
            <p className="text-xs text-mira-ink-secondary leading-relaxed">
              Every production batch passes physical seam and ±0.75 cm measurement inspection before entering sellable stock.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
