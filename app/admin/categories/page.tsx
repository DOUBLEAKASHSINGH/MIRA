"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  bannerUrl: string | null;
  parentId: string | null;
  parent: { id: string; name: string } | null;
  sortOrder: number;
  isActive: boolean;
  _count: { products: number; children: number };
}

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [parentId, setParentId] = useState("");
  const [bannerUrl, setBannerUrl] = useState("");
  const [sortOrder, setSortOrder] = useState(0);
  const [description, setDescription] = useState("");

  async function load() {
    const res = await fetch("/api/admin/categories");
    const json = await res.json();
    if (json.success) setCategories(json.data.categories);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        slug: slug || name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        parentId: parentId || null,
        bannerUrl: bannerUrl || "",
        sortOrder: Number(sortOrder),
        description,
      }),
    });
    if (res.ok) {
      setName("");
      setSlug("");
      setParentId("");
      setBannerUrl("");
      setSortOrder(0);
      setDescription("");
      load();
    }
  }

  async function toggleActive(cat: CategoryRow) {
    await fetch("/api/admin/categories", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: cat.id, isActive: !cat.isActive }),
    });
    load();
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-mira-border pb-4">
        <h1 className="font-serif text-3xl">Category &amp; Subcategory Hierarchy</h1>
        <p className="text-xs text-mira-ink-secondary">
          Manage top-level apparel categories, nested subcategories, sort orders, and banner imagery.
        </p>
      </div>

      <form
        onSubmit={handleCreate}
        className="border border-mira-border bg-white p-5 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
      >
        <div>
          <label className="block text-[11px] uppercase tracking-widest mb-1">Name *</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Casual Shirts"
            className="w-full border border-mira-border px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] uppercase tracking-widest mb-1">Slug</label>
          <input
            type="text"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="auto-generated"
            className="w-full border border-mira-border px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] uppercase tracking-widest mb-1">
            Parent Category (Optional Subcategory)
          </label>
          <select
            value={parentId}
            onChange={(e) => setParentId(e.target.value)}
            className="w-full border border-mira-border px-3 py-2 text-xs"
          >
            <option value="">Top-Level Category</option>
            {categories
              .filter((c) => !c.parentId)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  Inside: {c.name}
                </option>
              ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] uppercase tracking-widest mb-1">Banner URL</label>
          <input
            type="url"
            value={bannerUrl}
            onChange={(e) => setBannerUrl(e.target.value)}
            placeholder="https://..."
            className="w-full border border-mira-border px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] uppercase tracking-widest mb-1">Description</label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full border border-mira-border px-3 py-2 text-xs"
          />
        </div>
        <div className="flex gap-2 items-end">
          <div className="w-20">
            <label className="block text-[11px] uppercase tracking-widest mb-1">Order</label>
            <input
              type="number"
              value={sortOrder}
              onChange={(e) => setSortOrder(Number(e.target.value))}
              className="w-full border border-mira-border px-2 py-2 text-xs"
            />
          </div>
          <Button type="submit" size="sm" className="flex-1">
            Create Category
          </Button>
        </div>
      </form>

      <div className="border border-mira-border bg-white overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-mira-surface border-b border-mira-border uppercase text-[11px]">
            <tr>
              <th className="p-3">Category</th>
              <th className="p-3">Hierarchy</th>
              <th className="p-3">Slug</th>
              <th className="p-3">Order</th>
              <th className="p-3">Products</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-mira-border">
            {categories.map((c) => (
              <tr key={c.id}>
                <td className="p-3 font-medium">
                  {c.parent ? `↳ ${c.name}` : c.name}
                </td>
                <td className="p-3 text-mira-ink-secondary">
                  {c.parent ? `Subcategory of ${c.parent.name}` : "Top-Level"}
                </td>
                <td className="p-3 text-mira-ink-muted">/{c.slug}</td>
                <td className="p-3 tabular-nums">{c.sortOrder}</td>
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
