import { Suspense } from "react";
import { FitLabel } from "@prisma/client";
import {
  getCachedActiveCategories,
  queryStorefrontProducts,
} from "@/services/catalogue.service";
import { PlpBrowser } from "@/components/storefront/PlpBrowser";

export const dynamic = "force-dynamic";

export default async function WomenPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const [data, categories] = await Promise.all([
    queryStorefrontProducts({
      gender: "WOMEN",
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
    getCachedActiveCategories(),
  ]);

  return (
    <Suspense fallback={<div className="p-10 text-xs">Loading collection...</div>}>
      <PlpBrowser
        title="Women's Collection"
        subtitle="Architectural silhouettes, airy poplin, linen dresses, and tailored sets."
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
