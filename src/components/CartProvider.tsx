"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  addToCart as addToCartFn,
  cartCount,
  cartTotal,
  clearCart as clearCartFn,
  loadCart,
  saveCart,
} from "@/lib/cart";
import type { Cart, CartItem } from "@/lib/types";

type CartContextValue = {
  cart: Cart;
  total: number;
  count: number;
  setQty: (item: Omit<CartItem, "qty">, qty: number) => void;
  add: (item: Omit<CartItem, "qty">, delta?: number) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<Cart>({});
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setCart(loadCart());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) {
      saveCart(cart);
    }
  }, [cart, hydrated]);

  const add = useCallback((item: Omit<CartItem, "qty">, delta = 1) => {
    setCart((prev) => addToCartFn(prev, item, delta));
  }, []);

  const setQty = useCallback((item: Omit<CartItem, "qty">, qty: number) => {
    setCart((prev) => {
      const current = prev[item.variantId]?.qty ?? 0;
      return addToCartFn(prev, item, qty - current);
    });
  }, []);

  const clear = useCallback(() => {
    clearCartFn();
    setCart({});
  }, []);

  const value = useMemo(
    () => ({
      cart,
      total: cartTotal(cart),
      count: cartCount(cart),
      setQty,
      add,
      clear,
    }),
    [cart, setQty, add, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
