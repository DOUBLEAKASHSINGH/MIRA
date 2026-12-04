import Link from "next/link";
import { getCachedActiveCollections } from "@/services/catalogue.service";

export const dynamic = "force-dynamic";

export default async function CollectionsIndexPage() {
  const collections = await getCachedActiveCollections();

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-10 py-12">
      <div className="border-b border-mira-border pb-6 mb-10">
        <span className="text-[11px] uppercase tracking-[0.16em] text-mira-bronze">
          Curated Edits
        </span>
        <h1 className="mt-1 font-serif text-4xl sm:text-5xl">Collections</h1>
        <p className="mt-2 text-sm text-mira-ink-secondary max-w-xl">
          Seasonal capsule edits designed, graded, and produced inside MIRA&apos;s own atelier.
        </p>
      </div>

      {collections.length === 0 ? (
        <div className="border border-mira-border bg-white p-8 text-center text-xs text-mira-ink-secondary">
          No active collections found. Configure PostgreSQL and seed data or create collections in Admin Portal.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {collections.map((c) => (
            <Link
              key={c.id}
              href={`/collections/${c.slug}`}
              className="group border border-mira-border bg-white overflow-hidden"
            >
              <div className="aspect-[4/5] bg-mira-surface overflow-hidden">
                {c.heroImageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={c.heroImageUrl}
                    alt={c.name}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                )}
              </div>
              <div className="p-6">
                <h2 className="font-serif text-2xl">{c.name}</h2>
                {c.description && (
                  <p className="mt-2 text-xs text-mira-ink-secondary leading-relaxed">
                    {c.description}
                  </p>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
