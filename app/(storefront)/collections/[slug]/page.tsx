import { Suspense } from "react";
import { FitLabel } from "@prisma/client";
import {
  getCachedActiveCategories,
  getCachedActiveCollections,
  queryStorefrontProducts,
} from "@/services/catalogue.service";
import { PlpBrowser } from "@/components/storefront/PlpBrowser";

export const dynamic = "force-dynamic";

export default async function CollectionDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { slug } = await params;
  const sp = await searchParams;

  const [collections, categories, data] = await Promise.all([
    getCachedActiveCollections(),
    getCachedActiveCategories(),
    queryStorefrontProducts({
      collectionSlug: slug,
      categorySlug: sp.category,
      sizes: sp.size?.split(",").filter(Boolean),
      colours: sp.colour?.split(",").filter(Boolean),
      fits: sp.fit ? [sp.fit as FitLabel] : undefined,
      minPricePaise: sp.minPrice ? Number(sp.minPrice) : undefined,
      maxPricePaise: sp.maxPrice ? Number(sp.maxPrice) : undefined,
      inStockOnly: sp.inStockOnly === "true",
      sort: (sp.sort as "featured" | "newest" | "price_asc" | "price_desc") || "featured",
      page: Number(sp.page || "1"),
    }),
  ]);

  const col = collections.find((c) => c.slug === slug);

  return (
    <Suspense fallback={<div className="p-10 text-xs">Loading collection...</div>}>
      <PlpBrowser
        title={col?.name || slug.replace(/-/g, " ").toUpperCase()}
        subtitle={col?.description || "Curated MIRA capsule edit."}
        products={data.products}
        totalCount={data.totalCount}
        page={data.page}
        totalPages={data.totalPages}
        categories={categories}
        dbConfigured={data.dbConfigured}
      />
    </Suspense>
  );
}
