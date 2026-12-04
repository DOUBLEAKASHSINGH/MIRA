import { Suspense } from "react";
import { FitLabel } from "@prisma/client";
import {
  getCachedActiveCategories,
  queryStorefrontProducts,
} from "@/services/catalogue.service";
import { PlpBrowser } from "@/components/storefront/PlpBrowser";

export const dynamic = "force-dynamic";

export default async function CategoryDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { slug } = await params;
  const sp = await searchParams;

  const [categories, data] = await Promise.all([
    getCachedActiveCategories(),
    queryStorefrontProducts({
      categorySlug: slug,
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

  const cat = categories.find((c) => c.slug === slug);

  return (
    <Suspense fallback={<div className="p-10 text-xs">Loading category...</div>}>
      <PlpBrowser
        title={cat?.name || slug.replace(/-/g, " ").toUpperCase()}
        subtitle={cat?.description || "Tailored contemporary silhouettes from MIRA."}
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
