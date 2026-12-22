"use client";

import { useCart } from "@/lib/cart-store";

export function AddToCartButton({
  slug,
  label,
  soldOut = false,
  soldOutLabel,
}: {
  slug: string;
  label: string;
  /** Sin unidades: el botón queda desactivado y muestra soldOutLabel. */
  soldOut?: boolean;
  soldOutLabel?: string;
}) {
  const { add } = useCart();
  return (
    <button
      type="button"
      disabled={soldOut}
      onClick={() => add(slug)}
      className="rounded-full bg-olive-700 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-olive-800 disabled:cursor-not-allowed disabled:bg-black/20 disabled:text-black/50 disabled:hover:bg-black/20"
    >
      {soldOut ? (soldOutLabel ?? label) : label}
    </button>
  );
}
