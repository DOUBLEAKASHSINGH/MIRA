import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth/auth";
import { ADMIN_ROLES } from "@/lib/auth/rbac";
import { getProductBySlug } from "@/services/catalogue.service";
import { PdpView } from "@/components/storefront/PdpView";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug, false);
  if (!product) {
    return { title: "Garment | MIRA" };
  }
  return {
    title: product.seoTitle || `${product.name} | MIRA`,
    description:
      product.seoDescription ||
      product.shortDescription ||
      "Contemporary Indian apparel crafted in MIRA's own atelier.",
  };
}

export default async function ProductDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ preview?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const wantsPreview = sp.preview === "1";

  let allowPreview = false;
  if (wantsPreview) {
    const session = await auth();
    if (session?.user?.role && ADMIN_ROLES.includes(session.user.role)) {
      allowPreview = true;
    }
  }

  const product = await getProductBySlug(slug, allowPreview);
  if (!product) {
    notFound();
  }

  return <PdpView product={product} isPreview={allowPreview && product.status !== "ACTIVE"} />;
}
