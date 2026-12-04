"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Minus, Plus, Trash2, CheckCircle2, ShoppingBag } from "lucide-react";
import { useCartStore } from "@/store/cart-store";
import { formatPaiseToINR } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export default function CartPage() {
  const {
    cart,
    isLoading,
    error,
    fetchCart,
    updateQuantity,
    removeItem,
    applyCoupon,
    removeCoupon,
    clearError,
  } = useCartStore();
  const [promoCode, setPromoCode] = useState("");

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const items = cart?.items ?? [];

  async function onApplyCoupon(e: React.FormEvent) {
    e.preventDefault();
    if (!promoCode.trim()) return;
    const ok = await applyCoupon(promoCode);
    if (ok) setPromoCode("");
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-10 py-12">
      <h1 className="font-serif text-3xl sm:text-4xl border-b border-mira-border pb-5">
        Shopping Bag ({cart?.itemCount ?? 0})
      </h1>

      {error && (
        <div className="mt-4 flex items-center justify-between border border-red-200 bg-red-50 px-4 py-3 text-xs text-mira-danger">
          <span>{error}</span>
          <button onClick={clearError} className="underline">
            Dismiss
          </button>
        </div>
      )}

      {items.length === 0 ? (
        <div className="py-20 text-center space-y-4">
          <ShoppingBag className="h-12 w-12 mx-auto text-mira-ink-muted stroke-[1.2]" />
          <p className="font-serif text-2xl">Your bag is currently empty</p>
          <div className="flex justify-center gap-3">
            <Link href="/women"><Button variant="outline">Shop Women</Button></Link>
            <Link href="/men"><Button>Shop Men</Button></Link>
          </div>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-8 divide-y divide-mira-border border-t border-b border-mira-border">
            {items.map((item) => (
              <div key={item.id} className="flex gap-5 py-6">
                <Link
                  href={`/products/${item.productSlug}`}
                  className="h-32 w-24 shrink-0 bg-mira-surface border border-mira-border overflow-hidden"
                >
                  {item.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.imageUrl}
                      alt={item.productName}
                      className="h-full w-full object-cover"
                    />
                  )}
                </Link>
                <div className="flex-1 flex flex-col justify-between">
                  <div className="flex justify-between gap-4">
                    <div>
                      <Link
                        href={`/products/${item.productSlug}`}
                        className="text-base font-medium hover:underline"
                      >
                        {item.productName}
                      </Link>
                      <p className="mt-1 text-xs text-mira-ink-secondary">
                        Colour: {item.colour} · Size: {item.sizeLabel} · SKU: {item.skuCode}
                      </p>
                      <p className="mt-1 text-xs text-mira-ink-muted tabular-nums">
                        Unit Price: {formatPaiseToINR(item.unitPricePaise)}
                      </p>
                    </div>
                    <p className="text-sm font-semibold tabular-nums">
                      {formatPaiseToINR(item.lineTotalPaise)}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between">
                    <div className="inline-flex items-center border border-mira-border bg-white">
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        disabled={isLoading}
                        className="px-3 py-1.5 hover:bg-mira-surface"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="px-4 text-xs font-medium tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        disabled={isLoading || item.quantity >= item.availableStock}
                        className="px-3 py-1.5 hover:bg-mira-surface disabled:opacity-40"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <button
                      onClick={() => removeItem(item.id)}
                      disabled={isLoading}
                      className="inline-flex items-center gap-1.5 text-xs text-mira-ink-muted hover:text-mira-danger"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-4">
            <div className="border border-mira-border bg-white p-6 space-y-5">
              <h2 className="text-xs uppercase tracking-[0.14em] font-semibold border-b border-mira-border pb-3">
                Order Summary
              </h2>

              {cart?.qualifiesForFreeShipping ? (
                <div className="flex items-center gap-2 text-xs text-mira-success bg-mira-success/5 border border-mira-success/20 p-3">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  Complimentary shipping unlocked!
                </div>
              ) : (
                <div className="text-xs text-mira-ink-secondary bg-mira-canvas border border-mira-border p-3">
                  Add{" "}
                  <strong className="text-mira-ink-primary">
                    {formatPaiseToINR(cart?.remainingForFreeShippingPaise ?? 199900)}
                  </strong>{" "}
                  more for complimentary shipping.
                </div>
              )}

              {cart?.couponCode ? (
                <div className="flex items-center justify-between border border-mira-success/30 bg-mira-success/5 px-3 py-2 text-xs">
                  <span className="text-mira-success">
                    Code <strong>{cart.couponCode}</strong> applied
                  </span>
                  <button onClick={removeCoupon} className="underline">
                    Remove
                  </button>
                </div>
              ) : (
                <form onSubmit={onApplyCoupon} className="flex gap-2">
                  <input
                    type="text"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value)}
                    placeholder="Promo code (MIRA10)"
                    className="flex-1 border border-mira-border bg-mira-canvas px-3 py-2 text-xs uppercase placeholder:normal-case"
                  />
                  <Button type="submit" variant="outline" size="sm" disabled={isLoading}>
                    Apply
                  </Button>
                </form>
              )}

              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-mira-ink-secondary">Subtotal (incl. GST)</span>
                  <span className="tabular-nums">{formatPaiseToINR(cart?.subtotalPaise ?? 0)}</span>
                </div>
                {(cart?.discountPaise ?? 0) > 0 && (
                  <div className="flex justify-between text-mira-success">
                    <span>Promo Discount</span>
                    <span className="tabular-nums">
                      -{formatPaiseToINR(cart?.discountPaise ?? 0)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-mira-ink-secondary">Estimated Shipping</span>
                  <span className="tabular-nums">
                    {cart?.estimatedShippingPaise === 0
                      ? "Free"
                      : formatPaiseToINR(cart?.estimatedShippingPaise ?? 0)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-mira-border pt-3 text-sm font-semibold">
                  <span>Estimated Total</span>
                  <span className="tabular-nums">
                    {formatPaiseToINR(cart?.estimatedTotalPaise ?? 0)}
                  </span>
                </div>
              </div>

              <Link href="/checkout" className="block">
                <Button className="w-full h-12">Proceed to Checkout</Button>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
