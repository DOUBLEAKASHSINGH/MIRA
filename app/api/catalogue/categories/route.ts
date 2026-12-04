import { apiSuccess } from "@/lib/api/response";
import { getCachedActiveCategories } from "@/services/catalogue.service";

export async function GET() {
  const categories = await getCachedActiveCategories();
  return apiSuccess({ categories });
}
