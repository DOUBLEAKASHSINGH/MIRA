"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Heart,
  Ruler,
  Truck,
  Star,
  ZoomIn,
  X,
  Check,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import type { FitLabel, Gender } from "@prisma/client";
import { formatPaiseToINR } from "@/lib/utils";
import { useCartStore } from "@/store/cart-store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SizeGuideModal, type SizeGuideData } from "./SizeGuideModal";
import { getFitEaseProfile } from "@/lib/sizing/standards";

export interface PdpProductData {
  id: string;
  name: string;
  slug: string;
  shortDescription: string | null;
  fullDescription: string | null;
  highlights: string[];
  fabricComposition: string | null;
  careInstructions: string | null;
  fitLabel: FitLabel;
  gender: Gender;
  hsnCode: string;
  weightGrams: number;
  status: string;
  category: { id: string; name: string; slug: string };
  images: Array<{
    id: string;
    url: string;
    altText: string;
    colour: string | null;
    isPrimary: boolean;
  }>;
  variants: Array<{
    id: string;
    skuCode: string;
    colour: string;
    colourHex: string;
    sizeId: string;
    sizeLabel: string;
    sellingPricePaise: number;
    compareAtPricePaise: number | null;
    availableStock: number;
  }>;
  sizeGuide: SizeGuideData | null;
  reviews: Array<{
    id: string;
    rating: number;
    title: string | null;
    body: string;
    photoUrls: string[];
    isVerifiedPurchase: boolean;
    authorName: string;
    createdAt: string;
  }>;
  averageRating: number;
  reviewCount: number;
}

export function PdpView({
  product,
  isPreview = false,
}: {
  product: PdpProductData;
  isPreview?: boolean;
}) {
  const { addItem, isLoading: bagLoading } = useCartStore();

  const uniqueColours = Array.from(
    new Map(
      product.variants.map((v) => [v.colour, { name: v.colour, hex: v.colourHex }])
    ).values()
  );

  const [selectedColour, setSelectedColour] = useState<string>(
    uniqueColours[0]?.name || ""
  );
  const variantsForColour = product.variants.filter(
    (v) => v.colour === selectedColour
  );
  const defaultVariant =
    variantsForColour.find((v) => v.availableStock > 0) || variantsForColour[0];

  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    defaultVariant?.id || ""
  );
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [wishlistSaved, setWishlistSaved] = useState(false);
  const [wishlistMessage, setWishlistMessage] = useState<string | null>(null);
  const [bagFeedback, setBagFeedback] = useState<string | null>(null);

  // PIN code serviceability
  const [pincode, setPincode] = useState("");
  const [pinStatus, setPinStatus] = useState<{
    checked: boolean;
    serviceable?: boolean;
    codSupported?: boolean;
    daysMin?: number;
    daysMax?: number;
    error?: string;
  }>({ checked: false });
  const [pinLoading, setPinLoading] = useState(false);

  // Accordion tabs
  const [openTab, setOpenTab] = useState<"fit" | "fabric" | "shipping">("fit");

  // Review form
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewBody, setReviewBody] = useState("");
  const [reviewMsg, setReviewMsg] = useState<string | null>(null);

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ||
    variantsForColour[0] ||
    product.variants[0];
  const fitProfile = getFitEaseProfile(product.sizeGuide?.fitLabel || product.fitLabel);

  function handleColourSelect(colourName: string) {
    setSelectedColour(colourName);
    const matches = product.variants.filter((v) => v.colour === colourName);
    const sameSize = matches.find(
      (v) => v.sizeLabel === activeVariant?.sizeLabel
    );
    const fallback = matches.find((v) => v.availableStock > 0) || matches[0];
    if (sameSize) setSelectedVariantId(sameSize.id);
    else if (fallback) setSelectedVariantId(fallback.id);
  }

  async function handleAddToBag() {
    if (!activeVariant) return;
    setBagFeedback(null);
    const ok = await addItem(activeVariant.id, 1);
    if (!ok) {
      setBagFeedback("Selected size could not be added. Check stock availability.");
    }
  }

  async function handleWishlistToggle() {
    if (!activeVariant) return;
    setWishlistMessage(null);
    const res = await fetch("/api/wishlist", {
      method: wishlistSaved ? "DELETE" : "POST",
      headers: { "Content-Type": "application/json" },
      body: wishlistSaved ? undefined : JSON.stringify({ variantId: activeVariant.id }),
    });
    if (res.status === 401) {
      setWishlistMessage("Please sign in to save pieces to your wishlist.");
      return;
    }
    if (res.ok) {
      setWishlistSaved(!wishlistSaved);
      setWishlistMessage(
        !wishlistSaved ? "Saved to your wishlist." : "Removed from wishlist."
      );
    }
  }

  async function handlePinCheck(e: React.FormEvent) {
    e.preventDefault();
    setPinLoading(true);
    setPinStatus({ checked: false });
    try {
      const res = await fetch("/api/catalogue/serviceability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          postalCode: pincode,
          weightGrams: product.weightGrams,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setPinStatus({
          checked: true,
          serviceable: false,
          error: json.error?.message || "Invalid PIN code",
        });
      } else {
        setPinStatus({
          checked: true,
          serviceable: json.data.serviceable,
          codSupported: json.data.codSupported,
          daysMin: json.data.estimatedDaysMin,
          daysMax: json.data.estimatedDaysMax,
        });
      }
    } finally {
      setPinLoading(false);
    }
  }

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    setReviewMsg(null);
    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productId: product.id,
        rating: reviewRating,
        title: reviewTitle,
        body: reviewBody,
      }),
    });
    const json = await res.json();
    if (res.status === 401) {
      setReviewMsg("Please sign in to submit a review.");
      return;
    }
    if (!res.ok || !json.success) {
      setReviewMsg(json.error?.message || "Could not submit review.");
      return;
    }
    setReviewTitle("");
    setReviewBody("");
    setReviewMsg("Thank you! Your review has been posted.");
  }

  const stock = activeVariant?.availableStock ?? 0;

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-10 py-8">
      {isPreview && (
        <div className="mb-6 flex items-center justify-between border border-mira-warning/40 bg-mira-warning/10 px-4 py-3 text-xs text-mira-ink-primary">
          <span>
            <strong>ADMIN DRAFT PREVIEW MODE</strong> — Status: {product.status}. This page is hidden from customers until published.
          </span>
          <Link href="/admin/products" className="underline font-medium">
            Back to Admin
          </Link>
        </div>
      )}

      {/* Breadcrumbs */}
      <nav className="mb-6 text-xs text-mira-ink-muted flex items-center gap-2">
        <Link href="/" className="hover:text-mira-ink-primary">Home</Link>
        <span>/</span>
        <Link
          href={product.gender === "MEN" ? "/men" : "/women"}
          className="hover:text-mira-ink-primary capitalize"
        >
          {product.gender.toLowerCase()}
        </Link>
        <span>/</span>
        <Link
          href={`/categories/${product.category.slug}`}
          className="hover:text-mira-ink-primary"
        >
          {product.category.name}
        </Link>
        <span>/</span>
        <span className="text-mira-ink-primary">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
        {/* Left: 3:4 Portrait Cloudinary Gallery */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {product.images.length > 0 ? (
            product.images.map((img) => (
              <button
                key={img.id}
                type="button"
                onClick={() => setLightboxImage(img.url)}
                className="group relative aspect-[3/4] w-full overflow-hidden bg-mira-surface border border-mira-border text-left"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img.url}
                  alt={img.altText}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                />
                <span className="absolute bottom-3 right-3 bg-white/90 p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <ZoomIn className="h-4 w-4 text-mira-ink-primary" />
                </span>
              </button>
            ))
          ) : (
            <div className="aspect-[3/4] bg-mira-surface border border-mira-border flex items-center justify-center text-xs uppercase tracking-widest text-mira-ink-muted">
              No Product Imagery Uploaded
            </div>
          )}
        </div>

        {/* Right: Sticky Product Selection & Storytelling */}
        <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-24 lg:self-start">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] uppercase tracking-[0.14em] text-mira-bronze font-medium">
                {product.fitLabel} FIT · {product.category.name}
              </span>
              {product.reviewCount > 0 && (
                <a
                  href="#reviews"
                  className="inline-flex items-center gap-1 text-xs text-mira-ink-secondary hover:text-mira-ink-primary"
                >
                  <Star className="h-3.5 w-3.5 fill-mira-bronze text-mira-bronze" />
                  <span className="tabular-nums font-medium">{product.averageRating}</span>
                  <span>({product.reviewCount})</span>
                </a>
              )}
            </div>

            <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-normal text-mira-ink-primary">
              {product.name}
            </h1>

            <div className="mt-3 flex items-baseline gap-3">
              <span className="text-xl font-medium tabular-nums text-mira-ink-primary">
                {formatPaiseToINR(activeVariant?.sellingPricePaise ?? 0)}
              </span>
              {activeVariant?.compareAtPricePaise &&
                activeVariant.compareAtPricePaise > activeVariant.sellingPricePaise && (
                  <span className="text-sm text-mira-ink-muted line-through tabular-nums">
                    {formatPaiseToINR(activeVariant.compareAtPricePaise)}
                  </span>
                )}
            </div>
            <p className="mt-0.5 text-[11px] text-mira-ink-muted">
              Inclusive of all GST taxes · SKU: {activeVariant?.skuCode}
            </p>
          </div>

          {product.shortDescription && (
            <p className="text-sm text-mira-ink-secondary leading-relaxed">
              {product.shortDescription}
            </p>
          )}

          {/* Colour Selector */}
          <div className="space-y-2.5 pt-2">
            <div className="flex items-center justify-between text-xs">
              <span className="uppercase tracking-widest font-medium">
                Colour: <span className="text-mira-ink-secondary">{selectedColour}</span>
              </span>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {uniqueColours.map((c) => {
                const isSelected = c.name === selectedColour;
                return (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => handleColourSelect(c.name)}
                    title={c.name}
                    className={`h-8 w-8 rounded-full border-2 transition-all ${
                      isSelected
                        ? "border-mira-ink-primary ring-2 ring-mira-ink-primary/20 scale-105"
                        : "border-mira-border hover:border-mira-ink-muted"
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                );
              })}
            </div>
          </div>

          {/* Size Selector + Size Guide Modal Trigger */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="uppercase tracking-widest font-medium">
                Select Size (Indian Sizing)
              </span>
              {product.sizeGuide && (
                <button
                  type="button"
                  onClick={() => setSizeGuideOpen(true)}
                  className="inline-flex items-center gap-1.5 text-xs underline text-mira-ink-primary hover:text-mira-bronze"
                >
                  <Ruler className="h-3.5 w-3.5" />
                  Size Guide (cm / in)
                </button>
              )}
            </div>

            <div className="grid grid-cols-5 gap-2">
              {variantsForColour.map((v) => {
                const isSelected = v.id === activeVariant?.id;
                const soldOut = v.availableStock <= 0;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVariantId(v.id)}
                    className={`py-2.5 text-xs font-medium border transition-colors ${
                      isSelected
                        ? "bg-mira-ink-primary text-mira-canvas border-mira-ink-primary"
                        : soldOut
                        ? "bg-mira-surface/60 text-mira-ink-muted border-mira-border line-through"
                        : "bg-white text-mira-ink-primary border-mira-border hover:border-mira-ink-primary"
                    }`}
                  >
                    {v.sizeLabel}
                  </button>
                );
              })}
            </div>

            {/* Intended Fit Ease & Stock Availability */}
            <div className="pt-1 space-y-2">
              <div className="border border-mira-border bg-white px-3 py-2 text-[11px] text-mira-ink-secondary">
                <span className="font-semibold text-mira-ink-primary uppercase tracking-wider">
                  {fitProfile.shortTag} ({fitProfile.easeRangeCm})
                </span>
                <span className="mx-1.5">·</span>
                <span>{product.sizeGuide?.easeNotes || fitProfile.drapeSummary}</span>
              </div>
              <div>
                {stock <= 0 ? (
                  <Badge variant="destructive">Sold Out</Badge>
                ) : stock <= 3 ? (
                  <Badge variant="warning">Only {stock} left in stock</Badge>
                ) : (
                  <Badge variant="success">In Stock — {stock} left</Badge>
                )}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="space-y-3 pt-2">
            <Button
              type="button"
              onClick={handleAddToBag}
              disabled={stock <= 0 || bagLoading}
              className="w-full h-12"
            >
              {stock <= 0 ? "Sold Out" : bagLoading ? "Adding..." : "Add to Bag"}
            </Button>
            {bagFeedback && (
              <p className="text-xs text-mira-danger">{bagFeedback}</p>
            )}

            <Button
              type="button"
              variant="outline"
              onClick={handleWishlistToggle}
              className="w-full h-11 gap-2"
            >
              <Heart className={`h-4 w-4 ${wishlistSaved ? "fill-mira-ink-primary" : ""}`} />
              {wishlistSaved ? "Saved in Wishlist" : "Save to Wishlist"}
            </Button>
            {wishlistMessage && (
              <p className="text-xs text-mira-ink-secondary">{wishlistMessage}</p>
            )}
          </div>

          {/* Indian PIN Code Serviceability Checker */}
          <div className="border border-mira-border bg-white p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider font-medium">
              <Truck className="h-4 w-4 text-mira-bronze" />
              Check Delivery &amp; COD Availability
            </div>
            <form onSubmit={handlePinCheck} className="flex gap-2">
              <input
                type="text"
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
                placeholder="Enter 6-digit PIN (e.g. 110001)"
                className="flex-1 border border-mira-border bg-mira-canvas px-3 py-2 text-xs tabular-nums focus:border-mira-ink-primary focus:outline-none"
              />
              <Button type="submit" variant="outline" size="sm" disabled={pinLoading}>
                {pinLoading ? "Checking" : "Check"}
              </Button>
            </form>
            {pinStatus.checked && (
              <div className="text-xs pt-1">
                {pinStatus.serviceable ? (
                  <p className="text-mira-success flex items-center gap-1.5">
                    <Check className="h-3.5 w-3.5" />
                    Estimated delivery in {pinStatus.daysMin}–{pinStatus.daysMax} business days
                    {pinStatus.codSupported ? " · Cash on Delivery available" : " · Prepaid only"}
                  </p>
                ) : (
                  <p className="text-mira-danger">
                    {pinStatus.error || "Not currently serviceable at this PIN code."}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Storytelling Accordions */}
          <div className="divide-y divide-mira-border border-t border-b border-mira-border">
            {[
              {
                key: "fit" as const,
                title: "Garment Silhouette, Highlights & Fit",
                content: (
                  <div className="space-y-3 text-xs text-mira-ink-secondary leading-relaxed">
                    <div className="border border-mira-border bg-mira-canvas p-3 space-y-1">
                      <p className="font-semibold text-mira-ink-primary uppercase tracking-wider text-[11px]">
                        Intended Fit: {fitProfile.shortTag} ({fitProfile.easeRangeCm})
                      </p>
                      <p>{product.sizeGuide?.easeNotes || fitProfile.drapeSummary}</p>
                      <p className="text-[11px] text-mira-ink-muted">{fitProfile.bodyGuidance}</p>
                    </div>
                    <p>{product.fullDescription}</p>
                    {product.highlights.length > 0 && (
                      <ul className="list-disc pl-4 space-y-1">
                        {product.highlights.map((h) => (
                          <li key={h}>{h}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ),
              },
              {
                key: "fabric" as const,
                title: "Fabric Composition & Care",
                content: (
                  <div className="space-y-2 text-xs text-mira-ink-secondary leading-relaxed">
                    <p>
                      <strong className="text-mira-ink-primary">Textile:</strong>{" "}
                      {product.fabricComposition || "Natural breathable weave"}
                    </p>
                    <p>
                      <strong className="text-mira-ink-primary">Care:</strong>{" "}
                      {product.careInstructions || "Gentle cold wash, dry in shade."}
                    </p>
                    <p>
                      <strong className="text-mira-ink-primary">Origin:</strong> Designed, cut, stitched &amp; QC-inspected at MIRA&apos;s New Delhi Atelier.
                    </p>
                  </div>
                ),
              },
              {
                key: "shipping" as const,
                title: "Shipping & 7-Day Returns",
                content: (
                  <div className="space-y-2 text-xs text-mira-ink-secondary leading-relaxed">
                    <p>Complimentary express shipping on orders above ₹1,999. Standard shipping ₹99 below threshold.</p>
                    <p>Easy 7-day returns &amp; size exchanges on unworn garments with original tags intact.</p>
                  </div>
                ),
              },
            ].map((tab) => {
              const isOpen = openTab === tab.key;
              return (
                <div key={tab.key}>
                  <button
                    type="button"
                    onClick={() => setOpenTab(tab.key)}
                    className="flex w-full items-center justify-between py-3.5 text-xs uppercase tracking-widest font-medium text-left"
                  >
                    <span>{tab.title}</span>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </button>
                  {isOpen && <div className="pb-4">{tab.content}</div>}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Verified Customer Reviews */}
      <section id="reviews" className="mt-16 border-t border-mira-border pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-4 space-y-4">
            <h2 className="font-serif text-2xl text-mira-ink-primary">
              Customer Reviews
            </h2>
            <p className="text-xs text-mira-ink-secondary">
              {product.reviewCount > 0
                ? `Rated ${product.averageRating} out of 5 across ${product.reviewCount} review(s).`
                : "No customer reviews yet. Share your fit experience."}
            </p>

            <form
              onSubmit={handleReviewSubmit}
              className="border border-mira-border bg-white p-5 space-y-3"
            >
              <p className="text-xs uppercase tracking-widest font-semibold">
                Write a Review
              </p>
              <div>
                <label className="block text-[11px] text-mira-ink-secondary mb-1">
                  Rating
                </label>
                <select
                  value={reviewRating}
                  onChange={(e) => setReviewRating(Number(e.target.value))}
                  className="w-full border border-mira-border px-2.5 py-1.5 text-xs"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} Star{n > 1 ? "s" : ""}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder="Headline (e.g. Great linen drape)"
                className="w-full border border-mira-border px-2.5 py-1.5 text-xs"
              />
              <textarea
                required
                rows={3}
                value={reviewBody}
                onChange={(e) => setReviewBody(e.target.value)}
                placeholder="Share your thoughts on fabric, sizing & finish..."
                className="w-full border border-mira-border px-2.5 py-1.5 text-xs"
              />
              <Button type="submit" size="sm" variant="outline" className="w-full">
                Post Review
              </Button>
              {reviewMsg && <p className="text-xs text-mira-bronze">{reviewMsg}</p>}
            </form>
          </div>

          <div className="lg:col-span-8 space-y-4">
            {product.reviews.map((rev) => (
              <div
                key={rev.id}
                className="border border-mira-border bg-white p-5 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-mira-ink-primary">
                      {rev.authorName}
                    </span>
                    {rev.isVerifiedPurchase && (
                      <Badge variant="success">Verified Buyer</Badge>
                    )}
                  </div>
                  <span className="text-[11px] text-mira-ink-muted">
                    {new Date(rev.createdAt).toLocaleDateString("en-IN")}
                  </span>
                </div>
                <div className="flex items-center gap-0.5 text-mira-bronze">
                  {Array.from({ length: rev.rating }).map((_, idx) => (
                    <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                  ))}
                </div>
                {rev.title && (
                  <p className="text-sm font-medium text-mira-ink-primary">{rev.title}</p>
                )}
                <p className="text-xs text-mira-ink-secondary leading-relaxed">
                  {rev.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Size Guide Modal */}
      {product.sizeGuide && (
        <SizeGuideModal
          isOpen={sizeGuideOpen}
          onClose={() => setSizeGuideOpen(false)}
          productName={product.name}
          sizeGuide={product.sizeGuide}
          selectedSizeLabel={activeVariant?.sizeLabel}
        />
      )}

      {/* Full-Screen Image Lightbox */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => setLightboxImage(null)}
        >
          <button
            onClick={() => setLightboxImage(null)}
            className="absolute right-6 top-6 text-white p-2"
            aria-label="Close zoom"
          >
            <X className="h-6 w-6" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightboxImage}
            alt={product.name}
            className="max-h-[90vh] max-w-[90vw] object-contain"
          />
        </div>
      )}
    </div>
  );
}
