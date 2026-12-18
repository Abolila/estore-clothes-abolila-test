"use client";

import * as React from "react";

import { type CartLine as CartItem, getCart, saveCart } from "@/lib/cart";

export type { CartItem };

interface CartContextValue {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  addItem: (item: Omit<CartItem, "quantity"> & { quantity?: number }) => void;
  removeItem: (variantId: string) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  clearCart: () => void;
  isInCart: (variantId: string) => boolean;
  getItemQuantity: (variantId: string) => number;
}

const CartContext = React.createContext<CartContextValue | undefined>(undefined);

function loadCartFromStorage(): CartItem[] {
  if (typeof window === "undefined") return [];
  return getCart();
}

function saveCartToStorage(items: CartItem[]) {
  if (typeof window === "undefined") return;
  try {
    saveCart(items);
  } catch {
    console.error("Failed to save cart to localStorage");
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = React.useState<CartItem[]>([]);
  const [isLoaded, setIsLoaded] = React.useState(false);

  React.useEffect(() => {
    setItems(loadCartFromStorage());
    setIsLoaded(true);
    // Only update when the stored cart really differs. saveCart() below dispatches
    // this same event, so an unconditional setItems() caused an infinite render
    // loop that froze hydration (nothing clickable except rare survivors).
    const sync = () =>
      setItems((prev) => {
        const next = loadCartFromStorage();
        return JSON.stringify(prev) === JSON.stringify(next) ? prev : next;
      });
    window.addEventListener("abolila-cart-updated", sync);
    return () => window.removeEventListener("abolila-cart-updated", sync);
  }, []);

  React.useEffect(() => {
    if (isLoaded) {
      saveCartToStorage(items);
    }
  }, [items, isLoaded]);

  const itemCount = React.useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotal = React.useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items]
  );

  const addItem = React.useCallback(
    (newItem: Omit<CartItem, "quantity"> & { quantity?: number }) => {
      const quantity = newItem.quantity ?? 1;
      setItems((prev) => {
        const existingIndex = prev.findIndex(
          (item) => item.variantId === newItem.variantId
        );

        if (existingIndex >= 0) {
          const updated = [...prev];
          const existing = updated[existingIndex];
          const newQuantity = Math.min(
            existing.quantity + quantity,
            existing.maxStock
          );
          updated[existingIndex] = { ...existing, quantity: newQuantity };
          return updated;
        }

        return [
          ...prev,
          { ...newItem, quantity: Math.min(quantity, newItem.maxStock) },
        ];
      });
    },
    []
  );

  const removeItem = React.useCallback((variantId: string) => {
    setItems((prev) => prev.filter((item) => item.variantId !== variantId));
  }, []);

  const updateQuantity = React.useCallback(
    (variantId: string, quantity: number) => {
      if (quantity < 1) {
        removeItem(variantId);
        return;
      }
      setItems((prev) =>
        prev.map((item) =>
          item.variantId === variantId
            ? { ...item, quantity: Math.min(quantity, item.maxStock) }
            : item
        )
      );
    },
    [removeItem]
  );

  const clearCart = React.useCallback(() => {
    setItems([]);
  }, []);

  const isInCart = React.useCallback(
    (variantId: string) => items.some((item) => item.variantId === variantId),
    [items]
  );

  const getItemQuantity = React.useCallback(
    (variantId: string) =>
      items.find((item) => item.variantId === variantId)?.quantity ?? 0,
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        subtotal,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        isInCart,
        getItemQuantity,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = React.useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
