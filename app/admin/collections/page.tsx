"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface CollectionRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isActive: boolean;
  _count: { products: number };
}

export default function AdminCollectionsPage() {
  const [collections, setCollections] = useState<CollectionRow[]>([]);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [heroImageUrl, setHeroImageUrl] = useState("");
  const [description, setDescription] = useState("");

  async function load() {
    const res = await fetch("/api/admin/collections");
    const json = await res.json();
    if (json.success) setCollections(json.data.collections);
  }

  useEffect(() => {
    load();
  }, []);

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
      load();
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl">Seasonal Collections</h1>

      <form onSubmit={handleCreate} className="border border-mira-border bg-white p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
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
          placeholder="Hero Banner Image URL (HTTPS)"
          className="border border-mira-border px-3 py-2 text-xs"
        />
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Short description"
          className="border border-mira-border px-3 py-2 text-xs"
        />
        <Button type="submit" size="sm" className="sm:w-fit">
          Create Collection
        </Button>
      </form>

      <div className="border border-mira-border bg-white overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-mira-surface border-b border-mira-border uppercase text-[11px]">
            <tr>
              <th className="p-3">Collection</th>
              <th className="p-3">Slug</th>
              <th className="p-3">Products</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-mira-border">
            {collections.map((c) => (
              <tr key={c.id}>
                <td className="p-3 font-medium">{c.name}</td>
                <td className="p-3 text-mira-ink-muted">/{c.slug}</td>
                <td className="p-3 tabular-nums">{c._count.products}</td>
                <td className="p-3">
                  <Badge variant={c.isActive ? "success" : "outline"}>
                    {c.isActive ? "Active" : "Inactive"}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
