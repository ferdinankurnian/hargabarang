"use client";

import type { Cart, CartItem } from "./types";

const CART_KEY = "hargabarang-cart";

export function loadCart(): Cart {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Cart;
  } catch {
    return {};
  }
}

export function saveCart(cart: Cart): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

export function clearCart(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(CART_KEY);
}

export function cartTotal(cart: Cart): number {
  return Object.values(cart).reduce(
    (sum, item) => sum + item.harga * item.qty,
    0,
  );
}

export function cartCount(cart: Cart): number {
  return Object.values(cart).reduce((sum, item) => sum + item.qty, 0);
}

export function addToCart(
  cart: Cart,
  item: Omit<CartItem, "qty">,
  delta = 1,
): Cart {
  const existing = cart[item.variantId];
  const newQty = (existing?.qty ?? 0) + delta;

  if (newQty <= 0) {
    const next = { ...cart };
    delete next[item.variantId];
    return next;
  }

  return {
    ...cart,
    [item.variantId]: {
      ...item,
      qty: newQty,
    },
  };
}
