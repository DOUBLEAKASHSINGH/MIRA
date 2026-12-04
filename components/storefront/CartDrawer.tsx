"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { X, Minus, Plus, ShoppingBag, CheckCircle2, Trash2 } from "lucide-react";
import { useCartStore } from "@/store/cart-store";
import { formatPaiseToINR } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export function CartDrawer() {
  const {
    isOpen,
    closeDrawer,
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

  const [promoInput, setPromoInput] = useState("");

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  if (!isOpen) return null;

  const items = cart?.items ?? [];
  const threshold = cart?.freeShippingThresholdPaise ?? 199900;
  const netSubtotal = Math.max(0, (cart?.subtotalPaise ?? 0) - (cart?.discountPaise ?? 0));
  const progressPct = Math.min(100, Math.round((netSubtotal / threshold) * 100));

  async function handleApplyPromo(e: React.FormEvent) {
    e.preventDefault();
    if (!promoInput.trim()) return;
    const ok = await applyCoupon(promoInput);
    if (ok) setPromoInput("");
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
        onClick={closeDrawer}
      />

      {/* Drawer Panel */}
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-mira-canvas border-l border-mira-border shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-mira-border px-6 py-4 bg-white">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-4 w-4 text-mira-ink-primary" />
            <h2 className="font-sans text-xs font-semibold uppercase tracking-[0.14em] text-mira-ink-primary">
              Shopping Bag ({cart?.itemCount ?? 0})
            </h2>
          </div>
          <button
            onClick={closeDrawer}
            aria-label="Close shopping bag"
            className="p-1.5 text-mira-ink-secondary hover:text-mira-ink-primary"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Free Shipping Benchmark */}
        <div className="border-b border-mira-border bg-mira-surface px-6 py-3">
          {cart?.qualifiesForFreeShipping ? (
            <div className="flex items-center gap-2 text-xs text-mira-success font-medium">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>Complimentary shipping unlocked (Orders above ₹1,999)</span>
            </div>
          ) : (
            <div className="space-y-1.5">
              <p className="text-xs text-mira-ink-secondary">
                Add{" "}
                <span className="font-semibold text-mira-ink-primary tabular-nums">
                  {formatPaiseToINR(cart?.remainingForFreeShippingPaise ?? threshold)}
                </span>{" "}
                more for complimentary shipping
              </p>
              <div className="h-1 w-full bg-mira-border overflow-hidden">
                <div
                  className="h-full bg-mira-ink-primary transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mx-6 mt-3 flex items-center justify-between border border-red-200 bg-red-50 px-3 py-2 text-xs text-mira-danger">
            <span>{error}</span>
            <button onClick={clearError} className="underline ml-2">
              Dismiss
            </button>
          </div>
        )}

        {/* Line Items */}
        <div className="flex-1 overflow-y-auto px-6 py-4 divide-y divide-mira-border">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-16">
              <ShoppingBag className="h-10 w-10 text-mira-ink-muted mb-3 stroke-[1.25]" />
              <p className="font-serif text-xl text-mira-ink-primary">
                Your shopping bag is empty
              </p>
              <p className="mt-1 text-xs text-mira-ink-secondary max-w-xs">
                Explore MIRA&apos;s contemporary Indian tailoring starting at ₹790.
              </p>
              <div className="mt-6 flex gap-3">
                <Link href="/women" onClick={closeDrawer}>
                  <Button variant="outline" size="sm">
                    Shop Women
                  </Button>
                </Link>
                <Link href="/men" onClick={closeDrawer}>
                  <Button size="sm">Shop Men</Button>
                </Link>
              </div>
            </div>
          ) : (
            items.map((item) => (
              <div key={item.id} className="flex gap-4 py-4">
                <Link
                  href={`/products/${item.productSlug}`}
                  onClick={closeDrawer}
                  className="h-28 w-20 shrink-0 overflow-hidden bg-mira-surface border border-mira-border"
                >
                  {item.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.imageUrl}
                      alt={item.productName}
                      className="h-full w-full object-cover"
                    />
                  ) : null}
                </Link>
                <div className="flex flex-1 flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/products/${item.productSlug}`}
                        onClick={closeDrawer}
                        className="text-sm font-medium text-mira-ink-primary hover:underline"
                      >
                        {item.productName}
                      </Link>
                      <button
                        onClick={() => removeItem(item.id)}
                        disabled={isLoading}
                        aria-label="Remove item"
                        className="text-mira-ink-muted hover:text-mira-danger"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="mt-0.5 text-xs text-mira-ink-secondary">
                      {item.colour} / Size {item.sizeLabel}
                    </p>
                    <p className="mt-1 text-sm font-medium tabular-nums text-mira-ink-primary">
                      {formatPaiseToINR(item.lineTotalPaise)}
                    </p>
                  </div>

                  <div className="mt-2 flex items-center justify-between">
                    <div className="inline-flex items-center border border-mira-border bg-white">
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        disabled={isLoading}
                        className="px-2.5 py-1 text-xs hover:bg-mira-surface"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="px-3 text-xs font-medium tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        disabled={isLoading || item.quantity >= item.availableStock}
                        className="px-2.5 py-1 text-xs hover:bg-mira-surface disabled:opacity-40"
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                    {item.availableStock <= 3 && (
                      <span className="text-[11px] text-mira-warning">
                        Only {item.availableStock} left
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Totals & Actions */}
        {items.length > 0 && cart && (
          <div className="border-t border-mira-border bg-white px-6 py-4 space-y-4">
            {/* Coupon Box */}
            {cart.couponCode ? (
              <div className="flex items-center justify-between border border-mira-success/30 bg-mira-success/5 px-3 py-2 text-xs">
                <span className="text-mira-success font-medium">
                  Promo applied: <strong>{cart.couponCode}</strong> (-
                  {formatPaiseToINR(cart.discountPaise)})
                </span>
                <button
                  onClick={removeCoupon}
                  className="text-mira-ink-secondary underline hover:text-mira-ink-primary"
                >
                  Remove
                </button>
              </div>
            ) : (
              <form onSubmit={handleApplyPromo} className="flex gap-2">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="Promo code (e.g. MIRA10)"
                  className="flex-1 border border-mira-border bg-mira-canvas px-3 py-2 text-xs uppercase placeholder:normal-case focus:border-mira-ink-primary focus:outline-none"
                />
                <Button type="submit" variant="outline" size="sm" disabled={isLoading}>
                  Apply
                </Button>
              </form>
            )}

            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-mira-ink-secondary">
                <span>Subtotal (incl. GST)</span>
                <span className="tabular-nums text-mira-ink-primary">
                  {formatPaiseToINR(cart.subtotalPaise)}
                </span>
              </div>
              {cart.discountPaise > 0 && (
                <div className="flex justify-between text-mira-success">
                  <span>Discount</span>
                  <span className="tabular-nums">
                    -{formatPaiseToINR(cart.discountPaise)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-mira-ink-secondary">
                <span>Standard Courier</span>
                <span className="tabular-nums">
                  {cart.estimatedShippingPaise === 0
                    ? "Free"
                    : formatPaiseToINR(cart.estimatedShippingPaise)}
                </span>
              </div>
              <div className="flex justify-between border-t border-mira-border pt-2 text-sm font-semibold text-mira-ink-primary">
                <span>Estimated Total</span>
                <span className="tabular-nums">
                  {formatPaiseToINR(cart.estimatedTotalPaise)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Link href="/cart" onClick={closeDrawer}>
                <Button variant="outline" className="w-full">
                  View Bag
                </Button>
              </Link>
              <Link href="/checkout" onClick={closeDrawer}>
                <Button className="w-full">Checkout</Button>
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
