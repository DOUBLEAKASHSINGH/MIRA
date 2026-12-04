"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Upload,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Eye,
  CheckCircle2,
  Sparkles,
  Image as ImageIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getDefaultEaseNote, getFitEaseProfile } from "@/lib/sizing/standards";
import { rupeesToPaiseBigInt, rupeesToPaiseNumber } from "@/lib/money";
import { classifyPricingTier } from "@/lib/pricing/tiers";

interface CategoryOption {
  id: string;
  name: string;
  slug: string;
}

interface CollectionOption {
  id: string;
  name: string;
  slug: string;
}

interface SizeOption {
  id: string;
  label: string;
  garmentGroup: string;
}

interface SizeChartOption {
  id: string;
  name: string;
  garmentGroup: string;
}

export interface ProductImageDraft {
  id: string;
  publicId: string;
  url: string;
  secureUrl: string;
  altText: string;
  sortOrder: number;
  isPrimary: boolean;
}

export interface VariantDraft {
  id?: string;
  skuCode: string;
  barcode: string;
  colour: string;
  colourHex: string;
  sizeId: string;
  sizeLabel: string;
  sellingPriceRupees: string;
  compareAtPriceRupees: string;
  initialStock: number;
  isActive: boolean;
}

export interface InitialProductDraft {
  id?: string;
  name: string;
  slug: string;
  status: "DRAFT" | "ACTIVE" | "ARCHIVED";
  shortDescription: string;
  fullDescription: string;
  highlights: string[];
  fabricComposition: string;
  careInstructions: string;
  fitLabel: "REGULAR" | "SLIM" | "RELAXED" | "OVERSIZED";
  gender: "MEN" | "WOMEN" | "UNISEX";
  categoryId: string;
  collectionIds: string[];
  hsnCode: string;
  weightGrams: number;
  packageLengthCm: number;
  packageBreadthCm: number;
  packageHeightCm: number;
  tags: string[];
  seoTitle: string;
  seoDescription: string;
  isFeatured: boolean;
  sizeChartId: string;
  easeNotes: string;
  images: ProductImageDraft[];
  variants: VariantDraft[];
}

const PRESET_COLOURS = [
  { name: "Warm Oat", hex: "#DFD7CA", code: "OAT" },
  { name: "Chalk White", hex: "#F4F1EA", code: "CHK" },
  { name: "Charcoal", hex: "#2A2927", code: "CHR" },
  { name: "Ink Black", hex: "#181816", code: "BLK" },
  { name: "Stone Olive", hex: "#6B6E58", code: "OLV" },
  { name: "Bronze Clay", hex: "#8C5E3C", code: "BRZ" },
];

function slugify(str: string): string {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function ProductBuilder({
  initial,
  categories,
  collections,
  sizes,
  sizeCharts,
}: {
  initial?: InitialProductDraft;
  categories: CategoryOption[];
  collections: CollectionOption[];
  sizes: SizeOption[];
  sizeCharts: SizeChartOption[];
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [productId, setProductId] = useState<string | undefined>(initial?.id);
  const [status, setStatus] = useState<"DRAFT" | "ACTIVE" | "ARCHIVED">(
    initial?.status || "DRAFT"
  );

  // Tab 1: Basic Info
  const [name, setName] = useState(initial?.name || "");
  const [slug, setSlug] = useState(initial?.slug || "");
  const [slugEdited, setSlugEdited] = useState(Boolean(initial?.id));
  const [categoryId, setCategoryId] = useState(
    initial?.categoryId || categories[0]?.id || ""
  );
  const [gender, setGender] = useState<"MEN" | "WOMEN" | "UNISEX">(
    initial?.gender || "WOMEN"
  );
  const [fitLabel, setFitLabel] = useState<"REGULAR" | "SLIM" | "RELAXED" | "OVERSIZED">(
    initial?.fitLabel || "RELAXED"
  );
  const [collectionIds, setCollectionIds] = useState<string[]>(
    initial?.collectionIds || []
  );
  const [shortDescription, setShortDescription] = useState(
    initial?.shortDescription || ""
  );
  const [fullDescription, setFullDescription] = useState(
    initial?.fullDescription || ""
  );
  const [highlights, setHighlights] = useState<string[]>(
    initial?.highlights || []
  );
  const [highlightInput, setHighlightInput] = useState("");
  const [fabricComposition, setFabricComposition] = useState(
    initial?.fabricComposition || ""
  );
  const [careInstructions, setCareInstructions] = useState(
    initial?.careInstructions || ""
  );
  const [isFeatured, setIsFeatured] = useState(initial?.isFeatured || false);

  // Tab 2: Media
  const [images, setImages] = useState<ProductImageDraft[]>(
    initial?.images || []
  );
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [draggedImageIdx, setDraggedImageIdx] = useState<number | null>(null);
  const [directImageUrl, setDirectImageUrl] = useState("");
  const [directImageAlt, setDirectImageAlt] = useState("");

  // Tab 3: Variants & SKU Matrix
  const [variants, setVariants] = useState<VariantDraft[]>(
    initial?.variants || []
  );
  const [selectedColours, setSelectedColours] = useState<
    Array<{ name: string; hex: string; code: string }>
  >([PRESET_COLOURS[0]]);
  const [customColourName, setCustomColourName] = useState("");
  const [customColourHex, setCustomColourHex] = useState("#8C5E3C");
  const [sizeGroup, setSizeGroup] = useState<string>("SHIRTS");
  const [selectedSizeIds, setSelectedSizeIds] = useState<string[]>([]);
  const [defaultPriceRupees, setDefaultPriceRupees] = useState("1990");
  const [defaultMrpRupees, setDefaultMrpRupees] = useState("2490");
  const [defaultOpeningStock, setDefaultOpeningStock] = useState("15");

  // Tab 4: Sizing
  const [sizeChartId, setSizeChartId] = useState(
    initial?.sizeChartId || sizeCharts[0]?.id || ""
  );
  const [easeNotes, setEaseNotes] = useState(
    initial?.easeNotes || getDefaultEaseNote(initial?.fitLabel || "RELAXED")
  );

  // Tab 5: Shipping & SEO
  const [hsnCode, setHsnCode] = useState(initial?.hsnCode || "6205");
  const [weightGrams, setWeightGrams] = useState(initial?.weightGrams || 250);
  const [packageLengthCm, setPackageLengthCm] = useState(
    initial?.packageLengthCm || 30
  );
  const [packageBreadthCm, setPackageBreadthCm] = useState(
    initial?.packageBreadthCm || 22
  );
  const [packageHeightCm, setPackageHeightCm] = useState(
    initial?.packageHeightCm || 3
  );
  const [tagsInput, setTagsInput] = useState((initial?.tags || []).join(", "));
  const [seoTitle, setSeoTitle] = useState(initial?.seoTitle || "");
  const [seoDescription, setSeoDescription] = useState(
    initial?.seoDescription || ""
  );

  // Feedback
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  function handleNameChange(val: string) {
    setName(val);
    if (!slugEdited) {
      setSlug(slugify(val));
    }
  }

  function addHighlight() {
    if (!highlightInput.trim()) return;
    setHighlights((prev) => [...prev, highlightInput.trim()]);
    setHighlightInput("");
  }

  async function ensureSavedProductId(): Promise<string | null> {
    if (productId) return productId;
    if (!name.trim() || !categoryId) {
      setFeedback({
        type: "error",
        text: "Please enter Product Name and Category in Tab 1 first.",
      });
      return null;
    }
    const createdId = await saveProduct();
    return createdId;
  }

  async function saveProduct(): Promise<string | null> {
    setSaving(true);
    setFeedback(null);
    try {
      const payload = {
        name,
        slug: slug || slugify(name),
        shortDescription,
        fullDescription,
        highlights,
        fabricComposition,
        careInstructions,
        fitLabel,
        gender,
        categoryId,
        collectionIds,
        hsnCode,
        weightGrams: Number(weightGrams),
        packageLengthCm: Number(packageLengthCm),
        packageBreadthCm: Number(packageBreadthCm),
        packageHeightCm: Number(packageHeightCm),
        tags: tagsInput
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        seoTitle,
        seoDescription,
        isFeatured,
        sizeChartId: sizeChartId || undefined,
        easeNotes,
        variants: variants.map((v) => ({
          id: v.id,
          skuCode: v.skuCode,
          barcode: v.barcode || null,
          colour: v.colour,
          colourHex: v.colourHex,
          sizeId: v.sizeId,
          sellingPricePaise: rupeesToPaiseNumber(v.sellingPriceRupees || "0"),
          compareAtPricePaise: v.compareAtPriceRupees
            ? rupeesToPaiseNumber(v.compareAtPriceRupees)
            : null,
          initialStock: Number(v.initialStock || 0),
          isActive: v.isActive,
        })),
      };

      const res = await fetch(
        productId ? `/api/admin/products/${productId}` : "/api/admin/products",
        {
          method: productId ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const json = await res.json();
      if (!res.ok || !json.success) {
        setFeedback({
          type: "error",
          text: json.error?.message || "Failed to save product.",
        });
        return null;
      }

      const savedId = json.data.product.id as string;
      const savedSlug = json.data.product.slug as string;
      setProductId(savedId);
      setSlug(savedSlug);
      setFeedback({ type: "success", text: "Draft saved successfully." });

      if (!initial?.id) {
        router.replace(`/admin/products/${savedId}/edit`);
      }
      return savedId;
    } finally {
      setSaving(false);
    }
  }

  async function handlePublish() {
    if (!name.trim() || !categoryId) {
      setFeedback({
        type: "error",
        text: "Please enter Product Name and Category before publishing.",
      });
      return;
    }
    const id = await saveProduct();
    if (!id) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/products/${id}/publish`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        const detailStr = json.error?.details
          ?.map((d: { issue: string }) => d.issue)
          .join(" ");
        setFeedback({
          type: "error",
          text: `${json.error?.message || "Publish validation failed."} ${detailStr || ""}`,
        });
        return;
      }
      setStatus("ACTIVE");
      setFeedback({
        type: "success",
        text: "Published to live storefront! Cache revalidated immediately with zero redeployment.",
      });
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive() {
    if (!productId) return;
    setSaving(true);
    const res = await fetch(`/api/admin/products/${productId}/archive`, {
      method: "POST",
    });
    setSaving(false);
    if (res.ok) {
      setStatus("ARCHIVED");
      setFeedback({
        type: "success",
        text: "Product archived and removed from storefront PLPs.",
      });
    }
  }

  async function handleCloudinaryFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    const id = await ensureSavedProductId();
    if (!id) return;

    setUploadingMedia(true);
    setFeedback(null);
    try {
      for (const file of Array.from(files)) {
        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
          setFeedback({ type: "error", text: `Unsupported format: ${file.name}. Use JPEG, PNG, or WEBP.` });
          continue;
        }
        if (file.size > 5 * 1024 * 1024) {
          setFeedback({ type: "error", text: `${file.name} exceeds 5MB limit.` });
          continue;
        }

        const sigRes = await fetch("/api/admin/media/signature", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            folder: "mira/products",
            mimeType: file.type,
            fileSizeBytes: file.size,
          }),
        });
        const sigJson = await sigRes.json();
        if (!sigRes.ok || !sigJson.success) {
          setFeedback({
            type: "error",
            text: sigJson.error?.message || "Cloudinary credentials unavailable — use direct CDN URL below.",
          });
          break;
        }

        const { signature, timestamp, apiKey, cloudName, folder } = sigJson.data;
        const formData = new FormData();
        formData.append("file", file);
        formData.append("api_key", apiKey);
        formData.append("timestamp", String(timestamp));
        formData.append("signature", signature);
        formData.append("folder", folder);

        const uploadRes = await fetch(
          `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
          { method: "POST", body: formData }
        );
        const uploaded = await uploadRes.json();
        if (!uploadRes.ok) {
          setFeedback({ type: "error", text: "Cloudinary upload failed." });
          continue;
        }

        const syncRes = await fetch("/api/admin/media/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            productId: id,
            publicId: uploaded.public_id,
            url: uploaded.url,
            secureUrl: uploaded.secure_url,
            format: uploaded.format || "webp",
            width: uploaded.width || 1200,
            height: uploaded.height || 1600,
            bytes: uploaded.bytes || file.size,
            altText: `${name || "MIRA Garment"} portrait`,
            isPrimary: images.length === 0,
          }),
        });
        const syncJson = await syncRes.json();
        if (syncJson.success) {
          setImages((prev) => [...prev, syncJson.data.image]);
        }
      }
    } finally {
      setUploadingMedia(false);
    }
  }

  async function handleAddDirectUrl(e: React.FormEvent) {
    e.preventDefault();
    if (!directImageUrl.trim()) return;
    const id = await ensureSavedProductId();
    if (!id) return;

    const syncRes = await fetch("/api/admin/media/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productId: id,
        publicId: `cdn/${Date.now()}`,
        url: directImageUrl.trim(),
        secureUrl: directImageUrl.trim(),
        altText: directImageAlt.trim() || `${name} garment view`,
        isPrimary: images.length === 0,
      }),
    });
    const json = await syncRes.json();
    if (json.success) {
      setImages((prev) => [...prev, json.data.image]);
      setDirectImageUrl("");
      setDirectImageAlt("");
    }
  }

  async function syncImageOrder(nextImages: ProductImageDraft[], primaryId: string) {
    setImages(nextImages.map((img, idx) => ({ ...img, sortOrder: idx, isPrimary: img.id === primaryId })));
    if (!productId) return;
    await fetch("/api/admin/media/reorder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productId,
        orderedImageIds: nextImages.map((i) => i.id),
        primaryImageId: primaryId,
      }),
    });
  }

  async function removeImage(imgId: string) {
    await fetch(`/api/admin/media/sync?imageId=${imgId}`, { method: "DELETE" });
    setImages((prev) => prev.filter((i) => i.id !== imgId));
  }

  function generateSkuMatrix() {
    const groupSizes = sizes.filter(
      (s) => s.garmentGroup === sizeGroup && selectedSizeIds.includes(s.id)
    );
    if (selectedColours.length === 0 || groupSizes.length === 0) {
      setFeedback({
        type: "error",
        text: "Select at least 1 colour and 1 size to generate SKU variants.",
      });
      return;
    }

    const prefix = (slug || name || "STYLE")
      .split("-")
      .slice(0, 2)
      .map((s) => s.slice(0, 3).toUpperCase())
      .join("");

    const next: VariantDraft[] = [...variants];
    for (const col of selectedColours) {
      for (const sz of groupSizes) {
        const exists = next.some(
          (v) => v.colour === col.name && v.sizeId === sz.id
        );
        if (!exists) {
          next.push({
            skuCode: `MR-${prefix}-${col.code}-${sz.label}`,
            barcode: "",
            colour: col.name,
            colourHex: col.hex,
            sizeId: sz.id,
            sizeLabel: sz.label,
            sellingPriceRupees: defaultPriceRupees,
            compareAtPriceRupees: defaultMrpRupees,
            initialStock: Number(defaultOpeningStock || 0),
            isActive: true,
          });
        }
      }
    }
    setVariants(next);
    setFeedback({
      type: "success",
      text: `${next.length} SKU variant(s) configured. Click Save Draft to persist.`,
    });
  }

  const sizesInGroup = sizes.filter((s) => s.garmentGroup === sizeGroup);

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="border border-mira-border bg-white p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h1 className="font-serif text-2xl">
            {productId ? `Edit: ${name}` : "New Garment"}
          </h1>
          <Badge
            variant={
              status === "ACTIVE"
                ? "success"
                : status === "ARCHIVED"
                ? "destructive"
                : "warning"
            }
          >
            {status}
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={saveProduct} disabled={saving}>
            {saving ? "Saving..." : "Save Draft"}
          </Button>
          {slug && (
            <a
              href={`/products/${slug}?preview=1`}
              target="_blank"
              rel="noreferrer"
            >
              <Button type="button" variant="secondary" size="sm" className="gap-1.5">
                <Eye className="h-3.5 w-3.5" /> Preview PDP
              </Button>
            </a>
          )}
          <Button type="button" size="sm" onClick={handlePublish} disabled={saving} className="gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5" /> Publish to Storefront
          </Button>
          {productId && status !== "ARCHIVED" && (
            <Button type="button" variant="destructive" size="sm" onClick={handleArchive}>
              Archive
            </Button>
          )}
        </div>
      </div>

      {feedback && (
        <div
          className={`border px-4 py-3 text-xs ${
            feedback.type === "success"
              ? "border-mira-success/30 bg-mira-success/10 text-mira-success"
              : "border-red-200 bg-red-50 text-mira-danger"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* 5-Step Tabs */}
      <div className="flex overflow-x-auto border-b border-mira-border bg-white">
        {[
          { step: 1 as const, label: "1. Basic Info & Story" },
          { step: 2 as const, label: "2. Media Gallery" },
          { step: 3 as const, label: "3. Variants & SKU Matrix" },
          { step: 4 as const, label: "4. Indian Sizing" },
          { step: 5 as const, label: "5. Shipping & SEO" },
        ].map((t) => (
          <button
            key={t.step}
            type="button"
            onClick={() => setActiveTab(t.step)}
            className={`px-5 py-3.5 text-xs uppercase tracking-widest whitespace-nowrap border-b-2 transition-colors ${
              activeTab === t.step
                ? "border-mira-ink-primary text-mira-ink-primary font-semibold bg-mira-canvas/50"
                : "border-transparent text-mira-ink-secondary hover:text-mira-ink-primary"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: BASIC INFO */}
      {activeTab === 1 && (
        <div className="border border-mira-border bg-white p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] uppercase tracking-widest mb-1">
                Product Title *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="e.g. Relaxed Poplin Shirt"
                className="w-full border border-mira-border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-widest mb-1">
                URL Slug *
              </label>
              <input
                type="text"
                value={slug}
                onChange={(e) => {
                  setSlugEdited(true);
                  setSlug(slugify(e.target.value));
                }}
                placeholder="relaxed-poplin-shirt"
                className="w-full border border-mira-border px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-[11px] uppercase tracking-widest mb-1">
                Category *
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full border border-mira-border px-3 py-2 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-widest mb-1">
                Gender / Line
              </label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as "MEN" | "WOMEN" | "UNISEX")}
                className="w-full border border-mira-border px-3 py-2 text-sm"
              >
                <option value="WOMEN">Women</option>
                <option value="MEN">Men</option>
                <option value="UNISEX">Unisex</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-widest mb-1">
                Fit Silhouette
              </label>
              <select
                value={fitLabel}
                onChange={(e) => {
                  const next = e.target.value as "REGULAR" | "SLIM" | "RELAXED" | "OVERSIZED";
                  const prevDefault = getDefaultEaseNote(fitLabel);
                  setFitLabel(next);
                  if (!easeNotes || easeNotes === prevDefault) {
                    setEaseNotes(getDefaultEaseNote(next));
                  }
                }}
                className="w-full border border-mira-border px-3 py-2 text-sm"
              >
                <option value="REGULAR">Regular (+4 to +6 cm ease)</option>
                <option value="SLIM">Slim (+2 to +4 cm ease)</option>
                <option value="RELAXED">Relaxed (+6 to +9 cm ease)</option>
                <option value="OVERSIZED">Oversized (+10 to +14 cm ease)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-widest mb-1.5">
              Collections / Seasonal Edits
            </label>
            <div className="flex flex-wrap gap-3">
              {collections.map((col) => {
                const checked = collectionIds.includes(col.id);
                return (
                  <label
                    key={col.id}
                    className="inline-flex items-center gap-2 border border-mira-border px-3 py-1.5 text-xs cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setCollectionIds((p) => [...p, col.id]);
                        } else {
                          setCollectionIds((p) => p.filter((x) => x !== col.id));
                        }
                      }}
                    />
                    {col.name}
                  </label>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-widest mb-1">
              Short Summary (Card &amp; Above-Fold) *
            </label>
            <input
              type="text"
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              placeholder="Breathable Egyptian cotton poplin with a relaxed drop shoulder."
              className="w-full border border-mira-border px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-widest mb-1">
              Full Garment Story *
            </label>
            <textarea
              rows={4}
              value={fullDescription}
              onChange={(e) => setFullDescription(e.target.value)}
              className="w-full border border-mira-border px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] uppercase tracking-widest mb-1">
                Fabric Composition
              </label>
              <input
                type="text"
                value={fabricComposition}
                onChange={(e) => setFabricComposition(e.target.value)}
                placeholder="100% Giza Cotton Poplin"
                className="w-full border border-mira-border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-widest mb-1">
                Care Instructions
              </label>
              <input
                type="text"
                value={careInstructions}
                onChange={(e) => setCareInstructions(e.target.value)}
                placeholder="Machine wash cold, line dry in shade."
                className="w-full border border-mira-border px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-widest mb-1.5">
              Key Highlights (Bulleted)
            </label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={highlightInput}
                onChange={(e) => setHighlightInput(e.target.value)}
                placeholder="e.g. Mother-of-Pearl Buttons"
                className="flex-1 border border-mira-border px-3 py-2 text-xs"
              />
              <Button type="button" variant="outline" size="sm" onClick={addHighlight}>
                Add
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {highlights.map((h, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1.5 bg-mira-surface border border-mira-border px-2.5 py-1 text-xs"
                >
                  {h}
                  <button
                    type="button"
                    onClick={() => setHighlights((p) => p.filter((_, idx) => idx !== i))}
                    className="text-mira-danger"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
            />
            Feature this garment on Homepage Curated Arrivals
          </label>
        </div>
      )}

      {/* TAB 2: MEDIA GALLERY */}
      {activeTab === 2 && (
        <div className="border border-mira-border bg-white p-6 space-y-6">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              if (e.dataTransfer.files?.length) {
                void handleCloudinaryFiles(e.dataTransfer.files);
              }
            }}
            className={`border-2 border-dashed p-8 text-center space-y-3 transition-colors ${
              dragActive
                ? "border-mira-bronze bg-mira-bronze/5"
                : "border-mira-border bg-mira-canvas"
            }`}
          >
            <Upload className="h-8 w-8 mx-auto text-mira-bronze" />
            <p className="text-sm font-medium">
              Drag &amp; Drop Photos Here or Click to Upload to Cloudinary (3:4 Portrait Recommended)
            </p>
            <p className="text-xs text-mira-ink-muted">
              Supports JPEG, PNG, WEBP up to 5MB. Drag thumbnails below to reorder; Position 1 is the primary hero image.
            </p>
            <label className="inline-block cursor-pointer">
              <span className="inline-flex items-center gap-2 bg-mira-ink-primary text-mira-canvas px-5 py-2.5 text-xs uppercase tracking-widest">
                {uploadingMedia ? "Uploading..." : "Select Photos to Upload"}
              </span>
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => handleCloudinaryFiles(e.target.files)}
              />
            </label>
          </div>

          {/* Direct CDN URL Fallback */}
          <form onSubmit={handleAddDirectUrl} className="grid grid-cols-1 sm:grid-cols-5 gap-2 items-center border border-mira-border p-4 bg-mira-surface/40">
            <input
              type="url"
              value={directImageUrl}
              onChange={(e) => setDirectImageUrl(e.target.value)}
              placeholder="Or paste HTTPS Cloudinary/CDN Image URL..."
              className="sm:col-span-3 border border-mira-border bg-white px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={directImageAlt}
              onChange={(e) => setDirectImageAlt(e.target.value)}
              placeholder="Alt text (e.g. Front lookbook)"
              className="border border-mira-border bg-white px-3 py-2 text-xs"
            />
            <Button type="submit" variant="outline" size="sm" className="gap-1">
              <ImageIcon className="h-3.5 w-3.5" /> Attach URL
            </Button>
          </form>

          {/* Image Grid with Drag-and-Drop Reorder, Alt Text & Primary Selection */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {images.map((img, idx) => (
              <div
                key={img.id}
                draggable
                onDragStart={() => setDraggedImageIdx(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (draggedImageIdx === null || draggedImageIdx === idx) return;
                  const next = [...images];
                  const [moved] = next.splice(draggedImageIdx, 1);
                  next.splice(idx, 0, moved);
                  setDraggedImageIdx(null);
                  const pri = idx === 0 ? moved.id : next.find((i) => i.isPrimary)?.id || next[0].id;
                  void syncImageOrder(next, pri);
                }}
                className="border border-mira-border p-3 space-y-2 bg-mira-canvas/40 cursor-move"
              >
                <div className="aspect-[3/4] bg-mira-surface overflow-hidden border border-mira-border relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.secureUrl || img.url}
                    alt={img.altText}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute top-2 right-2 bg-white/90 text-mira-ink-primary text-[10px] px-1.5 py-0.5 border border-mira-border">
                    #{idx + 1}
                  </span>
                  {img.isPrimary && (
                    <span className="absolute top-2 left-2 bg-mira-ink-primary text-mira-canvas text-[10px] uppercase tracking-widest px-2 py-0.5">
                      Primary
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  value={img.altText}
                  onChange={(e) => {
                    const val = e.target.value;
                    setImages((prev) =>
                      prev.map((row) => (row.id === img.id ? { ...row, altText: val } : row))
                    );
                  }}
                  onBlur={() => {
                    if (!productId) return;
                    const pri = images.find((i) => i.isPrimary)?.id || images[0].id;
                    void fetch("/api/admin/media/reorder", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        productId,
                        orderedImageIds: images.map((i) => i.id),
                        primaryImageId: pri,
                        altUpdates: { [img.id]: img.altText },
                      }),
                    });
                  }}
                  placeholder="Alt text..."
                  className="w-full border border-mira-border bg-white px-2 py-1 text-[11px] text-mira-ink-secondary"
                />
                <div className="flex items-center justify-between gap-1">
                  <button
                    type="button"
                    onClick={() => syncImageOrder(images, img.id)}
                    className={`text-[11px] underline ${
                      img.isPrimary ? "font-semibold text-mira-success" : ""
                    }`}
                  >
                    {img.isPrimary ? "Hero Image" : "Set Primary"}
                  </button>
                  <div className="flex items-center gap-1">
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...images];
                          [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                          const pri = next.find((i) => i.isPrimary)?.id || next[0].id;
                          syncImageOrder(next, pri);
                        }}
                        className="p-1 border border-mira-border bg-white"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                    )}
                    {idx < images.length - 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...images];
                          [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                          const pri = next.find((i) => i.isPrimary)?.id || next[0].id;
                          syncImageOrder(next, pri);
                        }}
                        className="p-1 border border-mira-border bg-white"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => removeImage(img.id)}
                      className="p-1 border border-mira-border bg-white text-mira-danger"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: VARIANTS & SKU MATRIX */}
      {activeTab === 3 && (
        <div className="border border-mira-border bg-white p-6 space-y-6">
          <div className="bg-mira-canvas border border-mira-border p-5 space-y-4">
            <div className="flex items-center gap-2 text-xs uppercase tracking-widest font-semibold">
              <Sparkles className="h-4 w-4 text-mira-bronze" />
              SKU Matrix Generator
            </div>

            <div>
              <p className="text-[11px] uppercase tracking-wider text-mira-ink-secondary mb-2">
                1. Select Colours
              </p>
              <div className="flex flex-wrap gap-2">
                {PRESET_COLOURS.map((col) => {
                  const active = selectedColours.some((c) => c.name === col.name);
                  return (
                    <button
                      key={col.name}
                      type="button"
                      onClick={() =>
                        setSelectedColours((prev) =>
                          active ? prev.filter((c) => c.name !== col.name) : [...prev, col]
                        )
                      }
                      className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs border ${
                        active
                          ? "border-mira-ink-primary bg-mira-ink-primary text-mira-canvas"
                          : "border-mira-border bg-white"
                      }`}
                    >
                      <span
                        className="h-3 w-3 rounded-full border border-white/40"
                        style={{ backgroundColor: col.hex }}
                      />
                      {col.name}
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={customColourName}
                  onChange={(e) => setCustomColourName(e.target.value)}
                  placeholder="Custom colour name"
                  className="border border-mira-border bg-white px-2.5 py-1.5 text-xs"
                />
                <input
                  type="color"
                  value={customColourHex}
                  onChange={(e) => setCustomColourHex(e.target.value)}
                  className="h-8 w-10 border border-mira-border bg-white"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    if (!customColourName.trim()) return;
                    setSelectedColours((p) => [
                      ...p,
                      {
                        name: customColourName.trim(),
                        hex: customColourHex,
                        code: customColourName.trim().slice(0, 3).toUpperCase(),
                      },
                    ]);
                    setCustomColourName("");
                  }}
                >
                  <Plus className="h-3.5 w-3.5 mr-1" /> Add Colour
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-mira-ink-secondary mb-2">
                  2. Garment Size Group &amp; Sizes
                </p>
                <div className="flex gap-2 mb-2">
                  {["SHIRTS", "TROUSERS", "DRESSES"].map((grp) => (
                    <button
                      key={grp}
                      type="button"
                      onClick={() => {
                        setSizeGroup(grp);
                        setSelectedSizeIds([]);
                      }}
                      className={`px-3 py-1 text-[11px] uppercase border ${
                        sizeGroup === grp
                          ? "bg-mira-ink-primary text-mira-canvas border-mira-ink-primary"
                          : "bg-white border-mira-border"
                      }`}
                    >
                      {grp}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  {sizesInGroup.map((sz) => {
                    const checked = selectedSizeIds.includes(sz.id);
                    return (
                      <button
                        key={sz.id}
                        type="button"
                        onClick={() =>
                          setSelectedSizeIds((prev) =>
                            checked ? prev.filter((x) => x !== sz.id) : [...prev, sz.id]
                          )
                        }
                        className={`px-3 py-1.5 text-xs border ${
                          checked
                            ? "bg-mira-ink-primary text-mira-canvas border-mira-ink-primary"
                            : "bg-white border-mira-border"
                        }`}
                      >
                        {sz.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 items-end">
                <div>
                  <label className="block text-[11px] text-mira-ink-secondary mb-1">
                    Selling Price (₹)
                  </label>
                  <input
                    type="number"
                    value={defaultPriceRupees}
                    onChange={(e) => setDefaultPriceRupees(e.target.value)}
                    className="w-full border border-mira-border bg-white px-2.5 py-1.5 text-xs"
                  />
                  <p className="mt-1 text-[10px] text-mira-bronze">
                    {classifyPricingTier(rupeesToPaiseBigInt(defaultPriceRupees || "0")).shortLabel}
                  </p>
                </div>
                <div>
                  <label className="block text-[11px] text-mira-ink-secondary mb-1">
                    MRP (₹)
                  </label>
                  <input
                    type="number"
                    value={defaultMrpRupees}
                    onChange={(e) => setDefaultMrpRupees(e.target.value)}
                    className="w-full border border-mira-border bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-mira-ink-secondary mb-1">
                    Opening Stock
                  </label>
                  <input
                    type="number"
                    value={defaultOpeningStock}
                    onChange={(e) => setDefaultOpeningStock(e.target.value)}
                    className="w-full border border-mira-border bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>
            </div>

            <Button type="button" onClick={generateSkuMatrix} size="sm">
              Generate SKU Matrix
            </Button>
          </div>

          {/* Generated Variant Table */}
          {variants.length > 0 && (
            <div className="overflow-x-auto border border-mira-border">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-mira-surface border-b border-mira-border">
                  <tr>
                    <th className="p-3">SKU Code</th>
                    <th className="p-3">Colour</th>
                    <th className="p-3">Size</th>
                    <th className="p-3">Price (₹)</th>
                    <th className="p-3">MRP (₹)</th>
                    <th className="p-3">Stock</th>
                    <th className="p-3">Active</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-mira-border">
                  {variants.map((v, idx) => (
                    <tr key={`${v.colour}-${v.sizeId}`}>
                      <td className="p-2.5">
                        <input
                          type="text"
                          value={v.skuCode}
                          onChange={(e) =>
                            setVariants((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, skuCode: e.target.value } : row
                              )
                            )
                          }
                          className="border border-mira-border px-2 py-1 text-xs w-36"
                        />
                      </td>
                      <td className="p-2.5">{v.colour}</td>
                      <td className="p-2.5 font-medium">{v.sizeLabel}</td>
                      <td className="p-2.5">
                        <input
                          type="number"
                          value={v.sellingPriceRupees}
                          onChange={(e) =>
                            setVariants((prev) =>
                              prev.map((row, i) =>
                                i === idx
                                  ? { ...row, sellingPriceRupees: e.target.value }
                                  : row
                              )
                            )
                          }
                          className="border border-mira-border px-2 py-1 text-xs w-20 tabular-nums"
                        />
                      </td>
                      <td className="p-2.5">
                        <input
                          type="number"
                          value={v.compareAtPriceRupees}
                          onChange={(e) =>
                            setVariants((prev) =>
                              prev.map((row, i) =>
                                i === idx
                                  ? { ...row, compareAtPriceRupees: e.target.value }
                                  : row
                              )
                            )
                          }
                          className="border border-mira-border px-2 py-1 text-xs w-20 tabular-nums"
                        />
                      </td>
                      <td className="p-2.5">
                        <input
                          type="number"
                          value={v.initialStock}
                          onChange={(e) =>
                            setVariants((prev) =>
                              prev.map((row, i) =>
                                i === idx
                                  ? { ...row, initialStock: Number(e.target.value) }
                                  : row
                              )
                            )
                          }
                          className="border border-mira-border px-2 py-1 text-xs w-16 tabular-nums"
                        />
                      </td>
                      <td className="p-2.5">
                        <input
                          type="checkbox"
                          checked={v.isActive}
                          onChange={(e) =>
                            setVariants((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, isActive: e.target.checked } : row
                              )
                            )
                          }
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: INDIAN SIZING */}
      {activeTab === 4 && (
        <div className="border border-mira-border bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider">
              Attach Approved Finished-Garment Size Chart (CM)
            </h2>
            <a
              href="/admin/sizing/charts/new"
              target="_blank"
              rel="noreferrer"
              className="text-xs underline text-mira-bronze"
            >
              + Create Custom Size Chart
            </a>
          </div>
          <select
            value={sizeChartId}
            onChange={(e) => setSizeChartId(e.target.value)}
            className="w-full border border-mira-border px-3 py-2.5 text-sm"
          >
            <option value="">Select Size Chart...</option>
            {sizeCharts.map((sc) => (
              <option key={sc.id} value={sc.id}>
                {sc.name} ({sc.garmentGroup})
              </option>
            ))}
          </select>
          <div>
            <label className="block text-[11px] uppercase tracking-widest mb-1">
              Fit &amp; Ease Allowance Notes (Shown on PDP &amp; Size Guide Modal)
            </label>
            <input
              type="text"
              value={easeNotes}
              onChange={(e) => setEaseNotes(e.target.value)}
              className="w-full border border-mira-border px-3 py-2 text-sm"
            />
            <p className="mt-1 text-[11px] text-mira-ink-muted">
              Active Silhouette: <strong>{getFitEaseProfile(fitLabel).shortTag}</strong> ({getFitEaseProfile(fitLabel).easeRangeCm})
            </p>
          </div>
        </div>
      )}

      {/* TAB 5: SHIPPING & SEO */}
      {activeTab === 5 && (
        <div className="border border-mira-border bg-white p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <label className="block text-[11px] uppercase tracking-widest mb-1">
                HSN Code
              </label>
              <input
                type="text"
                value={hsnCode}
                onChange={(e) => setHsnCode(e.target.value)}
                className="w-full border border-mira-border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-widest mb-1">
                Weight (g)
              </label>
              <input
                type="number"
                value={weightGrams}
                onChange={(e) => setWeightGrams(Number(e.target.value))}
                className="w-full border border-mira-border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-widest mb-1">
                Length (cm)
              </label>
              <input
                type="number"
                value={packageLengthCm}
                onChange={(e) => setPackageLengthCm(Number(e.target.value))}
                className="w-full border border-mira-border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-widest mb-1">
                Breadth (cm)
              </label>
              <input
                type="number"
                value={packageBreadthCm}
                onChange={(e) => setPackageBreadthCm(Number(e.target.value))}
                className="w-full border border-mira-border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-widest mb-1">
                Height (cm)
              </label>
              <input
                type="number"
                value={packageHeightCm}
                onChange={(e) => setPackageHeightCm(Number(e.target.value))}
                className="w-full border border-mira-border px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-widest mb-1">
              Search Keywords / Tags (comma separated)
            </label>
            <input
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="linen, shirt, relaxed, summer"
              className="w-full border border-mira-border px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-widest mb-1">
              SEO Meta Title
            </label>
            <input
              type="text"
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
              className="w-full border border-mira-border px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-widest mb-1">
              SEO Meta Description
            </label>
            <textarea
              rows={3}
              value={seoDescription}
              onChange={(e) => setSeoDescription(e.target.value)}
              className="w-full border border-mira-border px-3 py-2 text-sm"
            />
          </div>
        </div>
      )}
    </div>
  );
}
