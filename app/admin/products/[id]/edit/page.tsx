import { notFound } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { paiseToRupeesString } from "@/lib/money";
import {
  ProductBuilder,
  type InitialProductDraft,
} from "@/components/admin/ProductBuilder";

export default async function EditAdminProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [product, categories, collections, sizes, sizeCharts] = await Promise.all([
    prisma.product.findUnique({
      where: { id },
      include: {
        collections: true,
        images: { orderBy: { sortOrder: "asc" } },
        variants: {
          include: { size: true, inventories: true },
          orderBy: { createdAt: "asc" },
        },
        sizeSpecifications: {
          where: { isActive: true },
          orderBy: { version: "desc" },
          take: 1,
        },
      },
    }),
    prisma.category.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.collection.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.size.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.sizeChart.findMany({ orderBy: { name: "asc" } }),
  ]);

  if (!product) notFound();

  const initial: InitialProductDraft = {
    id: product.id,
    name: product.name,
    slug: product.slug,
    status: product.status,
    shortDescription: product.shortDescription || "",
    fullDescription: product.fullDescription || "",
    highlights: Array.isArray(product.highlights) ? (product.highlights as string[]) : [],
    fabricComposition: product.fabricComposition || "",
    careInstructions: product.careInstructions || "",
    fitLabel: product.fitLabel,
    gender: product.gender,
    categoryId: product.categoryId,
    collectionIds: product.collections.map((c) => c.collectionId),
    hsnCode: product.hsnCode,
    weightGrams: product.weightGrams,
    packageLengthCm: Number(product.packageLengthCm),
    packageBreadthCm: Number(product.packageBreadthCm),
    packageHeightCm: Number(product.packageHeightCm),
    tags: Array.isArray(product.tags) ? (product.tags as string[]) : [],
    seoTitle: product.seoTitle || "",
    seoDescription: product.seoDescription || "",
    isFeatured: product.isFeatured,
    sizeChartId: product.sizeSpecifications[0]?.sizeChartId || "",
    easeNotes: product.sizeSpecifications[0]?.easeNotes || "",
    images: product.images.map((i) => ({
      id: i.id,
      publicId: i.publicId,
      url: i.url,
      secureUrl: i.secureUrl,
      altText: i.altText,
      sortOrder: i.sortOrder,
      isPrimary: i.isPrimary,
    })),
    variants: product.variants.map((v) => ({
      id: v.id,
      skuCode: v.skuCode,
      barcode: v.barcode || "",
      colour: v.colour,
      colourHex: v.colourHex,
      sizeId: v.sizeId,
      sizeLabel: v.size.label,
      sellingPriceRupees: paiseToRupeesString(
        v.sellingPricePaise,
        v.sellingPricePaise % 100n === 0n ? 0 : 2
      ),
      compareAtPriceRupees: v.compareAtPricePaise
        ? paiseToRupeesString(
            v.compareAtPricePaise,
            v.compareAtPricePaise % 100n === 0n ? 0 : 2
          )
        : "",
      initialStock: v.inventories.reduce((sum, inv) => sum + inv.onHandQty, 0),
      isActive: v.isActive,
    })),
  };

  return (
    <ProductBuilder
      initial={initial}
      categories={categories}
      collections={collections}
      sizes={sizes}
      sizeCharts={sizeCharts}
    />
  );
}
