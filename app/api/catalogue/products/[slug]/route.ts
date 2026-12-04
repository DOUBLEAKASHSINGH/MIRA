import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api/response";
import { getProductBySlug } from "@/services/catalogue.service";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const product = await getProductBySlug(slug, false);
  if (!product) {
    return apiError("PRODUCT_NOT_FOUND", "Product not found.", 404);
  }
  return apiSuccess(product);
}
