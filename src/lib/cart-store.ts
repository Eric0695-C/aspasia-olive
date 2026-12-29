"use client";

import { useSyncExternalStore } from "react";

// Carrito en el navegador (localStorage). Solo guarda slug + cantidad:
// los precios SIEMPRE se recalculan en el servidor al pagar.

export type CartItem = { slug: string; qty: number };

const KEY = "tienda-aceite-cart-v1";
const MAX_QTY = 20;
/** Marca que el cliente llega al carrito desde "Comprar ahora": el carrito enfoca el formulario de datos. */
export const BUY_NOW_FLAG = "tienda-aceite-buy-now";
const EMPTY: CartItem[] = [];
const listeners = new Set<() => void>();

let cache: CartItem[] = EMPTY;
let lastRaw: string | null | undefined;

function read(): CartItem[] {
  const raw = window.localStorage.getItem(KEY);
  if (raw !== lastRaw) {
    lastRaw = raw;
    try {
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      cache = Array.isArray(parsed)
        ? parsed.filter(
            (i): i is CartItem =>
              typeof i?.slug === "string" && Number.isInteger(i?.qty) && i.qty > 0,
          )
        : EMPTY;
    } catch {
      cache = EMPTY;
    }
  }
  return cache;
}

function write(items: CartItem[]) {
  window.localStorage.setItem(KEY, JSON.stringify(items));
  listeners.forEach((l) => l());
}

// Aviso de "producto añadido" (lo usa el minicarrito para mostrar el cartel). No se dispara al quitar ni al cambiar cantidades.
const addedListeners = new Set<(slug: string) => void>();

export function onCartAdd(listener: (slug: string) => void) {
  addedListeners.add(listener);
  return () => {
    addedListeners.delete(listener);
  };
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener); // cambios desde otra pestaña
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function useCart() {
  const items = useSyncExternalStore(subscribe, read, () => EMPTY);

  return {
    items,
    count: items.reduce((n, i) => n + i.qty, 0),
    add(slug: string, qty = 1) {
      const current = read();
      const found = current.find((i) => i.slug === slug);
      write(
        found
          ? current.map((i) =>
              i.slug === slug ? { ...i, qty: Math.min(MAX_QTY, i.qty + qty) } : i,
            )
          : [...current, { slug, qty: Math.min(MAX_QTY, qty) }],
      );
      addedListeners.forEach((l) => l(slug));
    },
    /** "Comprar ahora": deja el producto en el carrito (1 unidad si no estaba) sin mostrar el cartel de "añadido". */
    ensure(slug: string) {
      const current = read();
      if (!current.some((i) => i.slug === slug)) write([...current, { slug, qty: 1 }]);
      try {
        window.sessionStorage.setItem(BUY_NOW_FLAG, "1");
      } catch {
        // sin sessionStorage (modo privado estricto): el carrito funciona igual, solo no se enfoca el formulario
      }
    },
    setQty(slug: string, qty: number) {
      const current = read();
      write(
        qty <= 0
          ? current.filter((i) => i.slug !== slug)
          : current.map((i) =>
              i.slug === slug ? { ...i, qty: Math.min(MAX_QTY, qty) } : i,
            ),
      );
    },
    clear() {
      write([]);
    },
  };
}
