import { unstable_cache } from "next/cache";
import { FitLabel, Gender, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { cmToInches, toSafePaiseNumber } from "@/lib/money";
import { getDefaultEaseNote } from "@/lib/sizing/standards";

export interface StorefrontProductCard {
  id: string;
  name: string;
  slug: string;
  shortDescription: string | null;
  fitLabel: FitLabel;
  gender: Gender;
  category: { id: string; name: string; slug: string };
  primaryImage: { url: string; altText: string } | null;
  secondaryImage: { url: string; altText: string } | null;
  minSellingPricePaise: number;
  maxSellingPricePaise: number;
  compareAtPricePaise: number | null;
  availableColours: Array<{ name: string; hex: string }>;
  availableSizes: string[];
  totalAvailableStock: number;
  isFeatured: boolean;
  publishedAt: string | null;
}

export interface ProductQueryFilters {
  gender?: Gender;
  categorySlug?: string;
  collectionSlug?: string;
  sizes?: string[];
  colours?: string[];
  fits?: FitLabel[];
  minPricePaise?: number;
  maxPricePaise?: number;
  inStockOnly?: boolean;
  search?: string;
  sort?: "featured" | "newest" | "price_asc" | "price_desc";
  page?: number;
  limit?: number;
}

function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

/**
 * Fetches dynamic storefront products from PostgreSQL with strict customer-safe projection.
 * Tagged with `catalogue` for instant Next.js on-demand cache revalidation on admin publish.
 */
export async function queryStorefrontProducts(filters: ProductQueryFilters = {}) {
  if (!isDatabaseConfigured()) {
    return {
      dbConfigured: false,
      products: [] as StorefrontProductCard[],
      totalCount: 0,
      page: filters.page || 1,
      totalPages: 0,
    };
  }

  const page = Math.max(1, filters.page || 1);
  const limit = Math.min(48, Math.max(1, filters.limit || 20));

  const where: Prisma.ProductWhereInput = {
    status: "ACTIVE",
  };

  if (filters.gender) {
    where.OR = [{ gender: filters.gender }, { gender: "UNISEX" }];
  }

  if (filters.categorySlug) {
    where.category = {
      OR: [
        { slug: filters.categorySlug },
        { parent: { slug: filters.categorySlug } },
      ],
    };
  }

  if (filters.collectionSlug) {
    where.collections = {
      some: { collection: { slug: filters.collectionSlug, isActive: true } },
    };
  }

  if (filters.fits && filters.fits.length > 0) {
    where.fitLabel = { in: filters.fits };
  }

  if (filters.search && filters.search.trim()) {
    const q = filters.search.trim();
    where.AND = [
      {
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { shortDescription: { contains: q, mode: "insensitive" } },
          { fabricComposition: { contains: q, mode: "insensitive" } },
          { category: { name: { contains: q, mode: "insensitive" } } },
        ],
      },
    ];
  }

  const variantWhere: Prisma.ProductVariantWhereInput = { isActive: true };
  if (filters.sizes && filters.sizes.length > 0) {
    variantWhere.size = { label: { in: filters.sizes } };
  }
  if (filters.colours && filters.colours.length > 0) {
    variantWhere.colour = { in: filters.colours };
  }
  if (filters.minPricePaise !== undefined || filters.maxPricePaise !== undefined) {
    variantWhere.sellingPricePaise = {
      ...(filters.minPricePaise !== undefined ? { gte: BigInt(filters.minPricePaise) } : {}),
      ...(filters.maxPricePaise !== undefined ? { lte: BigInt(filters.maxPricePaise) } : {}),
    };
  }
  where.variants = { some: variantWhere };

  const orderBy: Prisma.ProductOrderByWithRelationInput[] =
    filters.sort === "newest"
      ? [{ publishedAt: "desc" }, { createdAt: "desc" }]
      : filters.sort === "featured"
      ? [{ isFeatured: "desc" }, { publishedAt: "desc" }]
      : [{ publishedAt: "desc" }];

  try {
    const rawProducts = await prisma.product.findMany({
      where,
      orderBy,
      select: {
        id: true,
        name: true,
        slug: true,
        shortDescription: true,
        fitLabel: true,
        gender: true,
        isFeatured: true,
        publishedAt: true,
        category: { select: { id: true, name: true, slug: true } },
        images: {
          orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
          take: 2,
          select: { secureUrl: true, url: true, altText: true },
        },
        variants: {
          where: { isActive: true },
          select: {
            colour: true,
            colourHex: true,
            sellingPricePaise: true,
            compareAtPricePaise: true,
            size: { select: { label: true, sortOrder: true } },
            inventories: {
              select: { onHandQty: true, reservedQty: true, heldQty: true },
            },
          },
        },
      },
    });

    let mapped: StorefrontProductCard[] = rawProducts.map((p) => {
      const prices = p.variants.map((v) => toSafePaiseNumber(v.sellingPricePaise));
      const comparePrices = p.variants
        .map((v) => (v.compareAtPricePaise ? toSafePaiseNumber(v.compareAtPricePaise) : null))
        .filter((n): n is number => n !== null);

      const colourMap = new Map<string, string>();
      const sizeSet = new Map<string, number>();
      let totalStock = 0;

      for (const v of p.variants) {
        if (!colourMap.has(v.colour)) {
          colourMap.set(v.colour, v.colourHex);
        }
        sizeSet.set(v.size.label, v.size.sortOrder);
        for (const inv of v.inventories) {
          totalStock += Math.max(0, inv.onHandQty - inv.reservedQty - inv.heldQty);
        }
      }

      const sortedSizes = Array.from(sizeSet.entries())
        .sort((a, b) => a[1] - b[1])
        .map(([label]) => label);

      return {
        id: p.id,
        name: p.name,
        slug: p.slug,
        shortDescription: p.shortDescription,
        fitLabel: p.fitLabel,
        gender: p.gender,
        category: p.category,
        primaryImage: p.images[0]
          ? { url: p.images[0].secureUrl || p.images[0].url, altText: p.images[0].altText }
          : null,
        secondaryImage: p.images[1]
          ? { url: p.images[1].secureUrl || p.images[1].url, altText: p.images[1].altText }
          : null,
        minSellingPricePaise: prices.length > 0 ? Math.min(...prices) : 0,
        maxSellingPricePaise: prices.length > 0 ? Math.max(...prices) : 0,
        compareAtPricePaise: comparePrices.length > 0 ? Math.max(...comparePrices) : null,
        availableColours: Array.from(colourMap.entries()).map(([name, hex]) => ({
          name,
          hex,
        })),
        availableSizes: sortedSizes,
        totalAvailableStock: totalStock,
        isFeatured: p.isFeatured,
        publishedAt: p.publishedAt ? p.publishedAt.toISOString() : null,
      };
    });

    if (filters.inStockOnly) {
      mapped = mapped.filter((p) => p.totalAvailableStock > 0);
    }

    if (filters.sort === "price_asc") {
      mapped.sort((a, b) => a.minSellingPricePaise - b.minSellingPricePaise);
    } else if (filters.sort === "price_desc") {
      mapped.sort((a, b) => b.minSellingPricePaise - a.minSellingPricePaise);
    }

    const totalCount = mapped.length;
    const totalPages = Math.ceil(totalCount / limit);
    const paged = mapped.slice((page - 1) * limit, page * limit);

    return {
      dbConfigured: true,
      products: paged,
      totalCount,
      page,
      totalPages,
    };
  } catch (err) {
    console.error("queryStorefrontProducts error:", err);
    return {
      dbConfigured: false,
      products: [] as StorefrontProductCard[],
      totalCount: 0,
      page,
      totalPages: 0,
    };
  }
}

export const getCachedFeaturedProducts = unstable_cache(
  async () => queryStorefrontProducts({ sort: "featured", limit: 8 }),
  ["storefront-featured-products"],
  { tags: ["catalogue"], revalidate: 3600 }
);

export const getCachedActiveCategories = unstable_cache(
  async () => {
    if (!isDatabaseConfigured()) return [];
    try {
      return await prisma.category.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
          bannerUrl: true,
          parentId: true,
        },
      });
    } catch {
      return [];
    }
  },
  ["storefront-categories"],
  { tags: ["catalogue"], revalidate: 3600 }
);

export const getCachedActiveCollections = unstable_cache(
  async () => {
    if (!isDatabaseConfigured()) return [];
    try {
      return await prisma.collection.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
          heroImageUrl: true,
        },
      });
    } catch {
      return [];
    }
  },
  ["storefront-collections"],
  { tags: ["catalogue"], revalidate: 3600 }
);

/**
 * Loads full PDP details including variant stock, Cloudinary gallery, reviews,
 * and finished-garment Indian size guide measurements (cm + inches).
 */
export async function getProductBySlug(slug: string, allowDraftPreview = false) {
  if (!isDatabaseConfigured()) return null;

  const getCached = unstable_cache(
    async (targetSlug: string, preview: boolean) => {
      try {
        const product = await prisma.product.findUnique({
          where: { slug: targetSlug },
          select: {
            id: true,
            name: true,
            slug: true,
            shortDescription: true,
            fullDescription: true,
            highlights: true,
            fabricComposition: true,
            careInstructions: true,
            fitLabel: true,
            gender: true,
            hsnCode: true,
            weightGrams: true,
            seoTitle: true,
            seoDescription: true,
            status: true,
            category: { select: { id: true, name: true, slug: true } },
            images: {
              orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
              select: {
                id: true,
                secureUrl: true,
                url: true,
                altText: true,
                colour: true,
                isPrimary: true,
                width: true,
                height: true,
              },
            },
            variants: {
              where: { isActive: true },
              orderBy: { size: { sortOrder: "asc" } },
              select: {
                id: true,
                skuCode: true,
                colour: true,
                colourHex: true,
                sellingPricePaise: true,
                compareAtPricePaise: true,
                size: { select: { id: true, label: true, garmentGroup: true, sortOrder: true } },
                inventories: {
                  select: { onHandQty: true, reservedQty: true, heldQty: true },
                },
              },
            },
            sizeSpecifications: {
              where: { isActive: true },
              orderBy: { version: "desc" },
              take: 1,
              select: {
                fitLabel: true,
                easeNotes: true,
                sizeChart: {
                  select: {
                    name: true,
                    garmentGroup: true,
                    notes: true,
                    entries: {
                      select: {
                        finishedValueCm: true,
                        size: { select: { label: true, sortOrder: true } },
                        garmentMeasurement: {
                          select: {
                            key: true,
                            displayLabel: true,
                            measurementMethod: true,
                            sortOrder: true,
                          },
                        },
                      },
                    },
                  },
                },
                tolerances: {
                  select: {
                    lowerToleranceCm: true,
                    upperToleranceCm: true,
                    garmentMeasurement: { select: { key: true, displayLabel: true } },
                  },
                },
              },
            },
            reviews: {
              where: { status: "APPROVED" },
              orderBy: { createdAt: "desc" },
              take: 20,
              select: {
                id: true,
                rating: true,
                title: true,
                body: true,
                photoUrls: true,
                isVerifiedPurchase: true,
                createdAt: true,
                user: { select: { name: true } },
              },
            },
          },
        });

        if (!product) return null;
        if (!preview && product.status !== "ACTIVE") return null;

        const spec = product.sizeSpecifications[0] || null;
        let sizeGuide: {
          chartName: string;
          garmentGroup: string;
          fitLabel: FitLabel;
          easeNotes: string | null;
          columns: Array<{ key: string; label: string; method: string }>;
          rows: Array<{
            size: string;
            values: Record<string, { cm: number; in: number }>;
          }>;
          tolerances: Array<{ label: string; lowerCm: number; upperCm: number }>;
        } | null = null;

        if (spec?.sizeChart) {
          const colsMap = new Map<string, { key: string; label: string; method: string; order: number }>();
          const rowMap = new Map<
            string,
            { sortOrder: number; values: Record<string, { cm: number; in: number }> }
          >();

          for (const entry of spec.sizeChart.entries) {
            const m = entry.garmentMeasurement;
            if (!colsMap.has(m.key)) {
              colsMap.set(m.key, {
                key: m.key,
                label: m.displayLabel,
                method: m.measurementMethod,
                order: m.sortOrder,
              });
            }
            const sizeLabel = entry.size.label;
            if (!rowMap.has(sizeLabel)) {
              rowMap.set(sizeLabel, { sortOrder: entry.size.sortOrder, values: {} });
            }
            const cm = Number(entry.finishedValueCm);
            rowMap.get(sizeLabel)!.values[m.key] = { cm, in: cmToInches(cm) };
          }

          sizeGuide = {
            chartName: spec.sizeChart.name,
            garmentGroup: spec.sizeChart.garmentGroup,
            fitLabel: spec.fitLabel,
            easeNotes: spec.easeNotes || getDefaultEaseNote(spec.fitLabel),
            columns: Array.from(colsMap.values())
              .sort((a, b) => a.order - b.order)
              .map(({ key, label, method }) => ({ key, label, method })),
            rows: Array.from(rowMap.entries())
              .sort((a, b) => a[1].sortOrder - b[1].sortOrder)
              .map(([size, data]) => ({ size, values: data.values })),
            tolerances: spec.tolerances.map((t) => ({
              label: t.garmentMeasurement.displayLabel,
              lowerCm: Number(t.lowerToleranceCm),
              upperCm: Number(t.upperToleranceCm),
            })),
          };
        }

        const reviewCount = product.reviews.length;
        const averageRating =
          reviewCount > 0
            ? Number(
                (
                  product.reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount
                ).toFixed(1)
              )
            : 0;

        return {
          id: product.id,
          name: product.name,
          slug: product.slug,
          shortDescription: product.shortDescription,
          fullDescription: product.fullDescription,
          highlights: Array.isArray(product.highlights)
            ? (product.highlights as string[])
            : [],
          fabricComposition: product.fabricComposition,
          careInstructions: product.careInstructions,
          fitLabel: product.fitLabel,
          gender: product.gender,
          hsnCode: product.hsnCode,
          weightGrams: product.weightGrams,
          seoTitle: product.seoTitle,
          seoDescription: product.seoDescription,
          status: product.status,
          category: product.category,
          images: product.images.map((img) => ({
            id: img.id,
            url: img.secureUrl || img.url,
            altText: img.altText,
            colour: img.colour,
            isPrimary: img.isPrimary,
          })),
          variants: product.variants.map((v) => {
            const availableStock = v.inventories.reduce(
              (sum, inv) => sum + Math.max(0, inv.onHandQty - inv.reservedQty - inv.heldQty),
              0
            );
            return {
              id: v.id,
              skuCode: v.skuCode,
              colour: v.colour,
              colourHex: v.colourHex,
              sizeId: v.size.id,
              sizeLabel: v.size.label,
              sellingPricePaise: toSafePaiseNumber(v.sellingPricePaise),
              compareAtPricePaise: v.compareAtPricePaise
                ? toSafePaiseNumber(v.compareAtPricePaise)
                : null,
              availableStock,
            };
          }),
          sizeGuide,
          reviews: product.reviews.map((r) => ({
            id: r.id,
            rating: r.rating,
            title: r.title,
            body: r.body,
            photoUrls: Array.isArray(r.photoUrls) ? (r.photoUrls as string[]) : [],
            isVerifiedPurchase: r.isVerifiedPurchase,
            authorName: r.user.name || "Verified MIRA Customer",
            createdAt: r.createdAt.toISOString(),
          })),
          averageRating,
          reviewCount,
        };
      } catch (err) {
        console.error("getProductBySlug error:", err);
        return null;
      }
    },
    [`product-detail-${slug}-${allowDraftPreview ? "preview" : "live"}`],
    { tags: ["catalogue", `product-${slug}`], revalidate: 3600 }
  );

  return getCached(slug, allowDraftPreview);
}
