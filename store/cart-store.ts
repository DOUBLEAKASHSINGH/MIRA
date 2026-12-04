"use client";

import { create } from "zustand";
import type { CartSummaryView } from "@/services/cart.service";

interface CartStoreState {
  isOpen: boolean;
  isLoading: boolean;
  error: string | null;
  cart: CartSummaryView | null;
  openDrawer: () => void;
  closeDrawer: () => void;
  fetchCart: () => Promise<void>;
  addItem: (variantId: string, quantity?: number) => Promise<boolean>;
  updateQuantity: (itemId: string, quantity: number) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
  applyCoupon: (code: string) => Promise<boolean>;
  removeCoupon: () => Promise<void>;
  clearError: () => void;
}

export const useCartStore = create<CartStoreState>((set) => ({
  isOpen: false,
  isLoading: false,
  error: null,
  cart: null,
  openDrawer: () => set({ isOpen: true }),
  closeDrawer: () => set({ isOpen: false }),
  clearError: () => set({ error: null }),

  fetchCart: async () => {
    try {
      const res = await fetch("/api/cart", { cache: "no-store" });
      const json = await res.json();
      if (json.success) {
        set({ cart: json.data });
      }
    } catch {
      // ignore initial background failure
    }
  },

  addItem: async (variantId, quantity = 1) => {
    set({ isLoading: true, error: null });
    try {
      const res = await fetch("/api/cart/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ variantId, quantity }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        set({
          isLoading: false,
          error: json.error?.message || "Could not add item to bag",
        });
        return false;
      }
      set({ cart: json.data, isLoading: false, isOpen: true });
      return true;
    } catch {
      set({ isLoading: false, error: "Network error adding item" });
      return false;
    }
  },

  updateQuantity: async (itemId, quantity) => {
    set({ isLoading: true, error: null });
    try {
      const res = await fetch(`/api/cart/items/${itemId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quantity }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        set({
          isLoading: false,
          error: json.error?.message || "Could not update quantity",
        });
        return;
      }
      set({ cart: json.data, isLoading: false });
    } catch {
      set({ isLoading: false, error: "Failed to update bag" });
    }
  },

  removeItem: async (itemId) => {
    set({ isLoading: true, error: null });
    try {
      const res = await fetch(`/api/cart/items/${itemId}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (json.success) {
        set({ cart: json.data, isLoading: false });
      } else {
        set({ isLoading: false });
      }
    } catch {
      set({ isLoading: false });
    }
  },

  applyCoupon: async (code) => {
    set({ isLoading: true, error: null });
    try {
      const res = await fetch("/api/cart/coupon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        set({
          isLoading: false,
          error: json.error?.message || "Invalid promo code",
        });
        return false;
      }
      set({ cart: json.data, isLoading: false });
      return true;
    } catch {
      set({ isLoading: false, error: "Could not apply promo code" });
      return false;
    }
  },

  removeCoupon: async () => {
    set({ isLoading: true, error: null });
    try {
      const res = await fetch("/api/cart/coupon", { method: "DELETE" });
      const json = await res.json();
      if (json.success) {
        set({ cart: json.data, isLoading: false });
      } else {
        set({ isLoading: false });
      }
    } catch {
      set({ isLoading: false });
    }
  },
}));
