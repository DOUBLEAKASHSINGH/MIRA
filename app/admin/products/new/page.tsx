import { prisma } from "@/lib/db/prisma";
import { ProductBuilder } from "@/components/admin/ProductBuilder";

export default async function NewAdminProductPage() {
  const [categories, collections, sizes, sizeCharts] = process.env.DATABASE_URL
    ? await Promise.all([
        prisma.category.findMany({ orderBy: { sortOrder: "asc" } }),
        prisma.collection.findMany({ orderBy: { sortOrder: "asc" } }),
        prisma.size.findMany({ orderBy: { sortOrder: "asc" } }),
        prisma.sizeChart.findMany({ orderBy: { name: "asc" } }),
      ])
    : [[], [], [], []];

  return (
    <ProductBuilder
      categories={categories}
      collections={collections}
      sizes={sizes}
      sizeCharts={sizeCharts}
    />
  );
}
