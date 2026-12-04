"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Trash2, ShoppingBag } from "lucide-react";
import { formatPaiseToINR } from "@/lib/utils";
import { useCartStore } from "@/store/cart-store";
import { Button } from "@/components/ui/button";

interface WishlistRow {
  id: string;
  productVariant: {
    id: string;
    colour: string;
    sellingPricePaise: number;
    size: { label: string };
    product: {
      name: string;
      slug: string;
      images: Array<{ secureUrl: string; url: string }>;
    };
  };
}

export default function AccountWishlistPage() {
  const [items, setItems] = useState<WishlistRow[]>([]);
  const { addItem } = useCartStore();

  async function load() {
    const res = await fetch("/api/wishlist");
    const json = await res.json();
    if (json.success) setItems(json.data.items);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleRemove(variantId: string) {
    await fetch(`/api/wishlist?variantId=${variantId}`, { method: "DELETE" });
    load();
  }

  async function handleMoveToBag(variantId: string) {
    const ok = await addItem(variantId, 1);
    if (ok) await handleRemove(variantId);
  }

  return (
    <div className="space-y-6">
      <h2 className="font-serif text-2xl">Saved Wishlist</h2>
      {items.length === 0 ? (
        <div className="border border-mira-border bg-white p-8 text-center text-xs text-mira-ink-secondary">
          No pieces saved in your wishlist yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          {items.map((row) => {
            const v = row.productVariant;
            const img = v.product.images[0]?.secureUrl || v.product.images[0]?.url;
            return (
              <div key={row.id} className="border border-mira-border bg-white p-4 space-y-3">
                <Link
                  href={`/products/${v.product.slug}`}
                  className="block aspect-[3/4] bg-mira-surface overflow-hidden"
                >
                  {img && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={img} alt={v.product.name} className="h-full w-full object-cover" />
                  )}
                </Link>
                <div>
                  <Link href={`/products/${v.product.slug}`} className="text-sm font-medium hover:underline">
                    {v.product.name}
                  </Link>
                  <p className="text-xs text-mira-ink-secondary">
                    {v.colour} / Size {v.size.label}
                  </p>
                  <p className="mt-1 text-sm font-medium tabular-nums">
                    {formatPaiseToINR(v.sellingPricePaise)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => handleMoveToBag(v.id)}
                    className="flex-1 gap-1.5"
                  >
                    <ShoppingBag className="h-3.5 w-3.5" /> Move to Bag
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleRemove(v.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
