import { revalidatePath, revalidateTag } from "next/cache";

/**
 * Triggers Next.js on-demand cache revalidation so storefront updates
 * appear immediately without code changes or redeployment.
 */
export function revalidateStorefrontCatalogue(productSlug?: string) {
  revalidateTag("catalogue");
  if (productSlug) {
    revalidateTag(`product-${productSlug}`);
    revalidatePath(`/products/${productSlug}`);
  }
  revalidatePath("/");
  revalidatePath("/men");
  revalidatePath("/women");
  revalidatePath("/new-in");
  revalidatePath("/collections");
  revalidatePath("/search");
}
