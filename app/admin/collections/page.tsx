"use client";

import { useEffect, useState } from "react";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface CollectionRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  heroImageUrl: string | null;
  isActive: boolean;
  _count: { products: number };
}

export default function AdminCollectionsPage() {
  const [collections, setCollections] = useState<CollectionRow[]>([]);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [heroImageUrl, setHeroImageUrl] = useState("");
  const [description, setDescription] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/admin/collections");
    const json = await res.json();
    if (json.success) setCollections(json.data.collections);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleBannerUpload(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    setUploadMsg(null);
    try {
      const sigRes = await fetch("/api/admin/media/signature", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          folder: "mira/collections",
          mimeType: file.type,
          fileSizeBytes: file.size,
        }),
      });
      const sigJson = await sigRes.json();
      if (!sigRes.ok || !sigJson.success) {
        setUploadMsg(sigJson.error?.message || "Cloudinary unavailable — paste URL instead.");
        return;
      }

      const { signature, timestamp, apiKey, cloudName, folder } = sigJson.data;
      const fd = new FormData();
      fd.append("file", file);
      fd.append("api_key", apiKey);
      fd.append("timestamp", String(timestamp));
      fd.append("signature", signature);
      fd.append("folder", folder);

      const upRes = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
        method: "POST",
        body: fd,
      });
      const uploaded = await upRes.json();
      if (upRes.ok && uploaded.secure_url) {
        setHeroImageUrl(uploaded.secure_url);
        setUploadMsg("Hero banner uploaded to Cloudinary.");
      }
    } finally {
      setUploading(false);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/collections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        slug: slug || name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        heroImageUrl,
        description,
      }),
    });
    if (res.ok) {
      setName("");
      setSlug("");
      setHeroImageUrl("");
      setDescription("");
      setUploadMsg(null);
      load();
    }
  }

  async function toggleActive(col: CollectionRow) {
    await fetch("/api/admin/collections", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: col.id, isActive: !col.isActive }),
    });
    load();
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-mira-border pb-4">
        <h1 className="font-serif text-3xl">Seasonal Capsule Collections</h1>
        <p className="text-xs text-mira-ink-secondary">
          Curate seasonal edits with Cloudinary hero banners and instant storefront visibility controls.
        </p>
      </div>

      <form onSubmit={handleCreate} className="border border-mira-border bg-white p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Collection Name (e.g. Winter Wool Edit)"
            className="border border-mira-border px-3 py-2 text-xs"
          />
          <input
            type="text"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="Slug (auto-generated if empty)"
            className="border border-mira-border px-3 py-2 text-xs"
          />
          <input
            type="url"
            value={heroImageUrl}
            onChange={(e) => setHeroImageUrl(e.target.value)}
            placeholder="Hero Banner Image URL (or upload below)"
            className="border border-mira-border px-3 py-2 text-xs"
          />
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Editorial capsule description"
            className="border border-mira-border px-3 py-2 text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 border border-mira-border px-3 py-2 text-xs cursor-pointer hover:bg-mira-surface">
            <Upload className="h-3.5 w-3.5 text-mira-bronze" />
            <span>{uploading ? "Uploading Banner..." : "Upload Hero Banner to Cloudinary"}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => handleBannerUpload(e.target.files?.[0])}
            />
          </label>
          <Button type="submit" size="sm">
            Create Collection
          </Button>
          {uploadMsg && <span className="text-xs text-mira-bronze">{uploadMsg}</span>}
        </div>
      </form>

      <div className="border border-mira-border bg-white overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-mira-surface border-b border-mira-border uppercase text-[11px]">
            <tr>
              <th className="p-3">Banner</th>
              <th className="p-3">Collection</th>
              <th className="p-3">Slug</th>
              <th className="p-3">Products</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-mira-border">
            {collections.map((c) => (
              <tr key={c.id}>
                <td className="p-3">
                  <div className="h-10 w-16 bg-mira-surface border border-mira-border overflow-hidden">
                    {c.heroImageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={c.heroImageUrl} alt={c.name} className="h-full w-full object-cover" />
                    )}
                  </div>
                </td>
                <td className="p-3 font-medium">{c.name}</td>
                <td className="p-3 text-mira-ink-muted">/{c.slug}</td>
                <td className="p-3 tabular-nums">{c._count.products}</td>
                <td className="p-3">
                  <button type="button" onClick={() => toggleActive(c)}>
                    <Badge variant={c.isActive ? "success" : "outline"}>
                      {c.isActive ? "Active (Click to Hide)" : "Inactive"}
                    </Badge>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
