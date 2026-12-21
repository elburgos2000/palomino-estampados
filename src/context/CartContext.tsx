"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { DesignJsonV1 } from "@/contracts/design";
import { calculateVolumeUnitPrice } from "@/contracts/design";

export interface CartItem {
  cartItemId: string;
  skuId: string;
  productName: string;
  colorId: string;
  colorName: string;
  sizeCode: string;
  sizeLabel: string;
  fitNote: string;
  technique: string;
  baseUnitPriceCop: number;
  quantity: number;
  previewDataUrl: string;
  designJson: DesignJsonV1;
  dpiLabel: string;
  addedAt: string;
}

interface CartContextValue {
  items: CartItem[];
  isOpen: boolean;
  totalUnits: number;
  totalCop: number;
  openCart: () => void;
  closeCart: () => void;
  addItem: (item: Omit<CartItem, "cartItemId" | "addedAt">) => void;
  updateQuantity: (cartItemId: string, nextQty: number) => void;
  removeItem: (cartItemId: string) => void;
  clearCart: () => void;
}

const STORAGE_KEY = "palomino_studio_cart_v1";

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setItems(parsed);
      }
    } catch {
      // ignore corrupted local storage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage quota errors for large previews
    }
  }, [items, hydrated]);

  const addItem = (item: Omit<CartItem, "cartItemId" | "addedAt">) => {
    const newItem: CartItem = {
      ...item,
      cartItemId: `ci-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      addedAt: new Date().toISOString(),
    };
    setItems((prev) => [newItem, ...prev]);
    setIsOpen(true);
  };

  const updateQuantity = (cartItemId: string, nextQty: number) => {
    if (nextQty <= 0) {
      setItems((prev) => prev.filter((item) => item.cartItemId !== cartItemId));
      return;
    }
    setItems((prev) =>
      prev.map((item) =>
        item.cartItemId === cartItemId
          ? { ...item, quantity: Math.min(500, Math.floor(nextQty)) }
          : item
      )
    );
  };

  const removeItem = (cartItemId: string) => {
    setItems((prev) => prev.filter((item) => item.cartItemId !== cartItemId));
  };

  const clearCart = () => setItems([]);

  const { totalUnits, totalCop } = useMemo(() => {
    let units = 0;
    let total = 0;
    for (const item of items) {
      units += item.quantity;
      total += calculateVolumeUnitPrice(
        item.baseUnitPriceCop,
        item.quantity
      ).subtotalCop;
    }
    return { totalUnits: units, totalCop: total };
  }, [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        isOpen,
        totalUnits,
        totalCop,
        openCart: () => setIsOpen(true),
        closeCart: () => setIsOpen(false),
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider");
  }
  return ctx;
}
