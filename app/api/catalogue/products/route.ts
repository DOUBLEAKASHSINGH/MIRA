import { NextRequest } from "next/server";
import { FitLabel, Gender } from "@prisma/client";
import { apiSuccess, apiError } from "@/lib/api/response";
import { queryStorefrontProducts } from "@/services/catalogue.service";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const genderParam = sp.get("gender")?.toUpperCase();
    const gender =
      genderParam === "MEN" || genderParam === "WOMEN" || genderParam === "UNISEX"
        ? (genderParam as Gender)
        : undefined;

    const fitParam = sp.get("fit");
    const fits = fitParam
      ? (fitParam
          .split(",")
          .map((f) => f.trim().toUpperCase())
          .filter((f) => ["REGULAR", "SLIM", "RELAXED", "OVERSIZED"].includes(f)) as FitLabel[])
      : undefined;

    const result = await queryStorefrontProducts({
      gender,
      categorySlug: sp.get("category") || undefined,
      collectionSlug: sp.get("collection") || undefined,
      sizes: sp.get("size")?.split(",").map((s) => s.trim()).filter(Boolean),
      colours: sp.get("colour")?.split(",").map((c) => c.trim()).filter(Boolean),
      fits,
      minPricePaise: sp.get("minPrice") ? Number(sp.get("minPrice")) : undefined,
      maxPricePaise: sp.get("maxPrice") ? Number(sp.get("maxPrice")) : undefined,
      inStockOnly: sp.get("inStockOnly") === "true",
      search: sp.get("q") || undefined,
      sort: (sp.get("sort") as "featured" | "newest" | "price_asc" | "price_desc") || "featured",
      page: Number(sp.get("page") || "1"),
      limit: Number(sp.get("limit") || "20"),
    });

    return apiSuccess(result);
  } catch (error) {
    return apiError(
      "CATALOGUE_QUERY_FAILED",
      error instanceof Error ? error.message : "Failed to load products",
      500
    );
  }
}
