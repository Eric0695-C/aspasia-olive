"use client";

import { useCart } from "@/lib/cart-store";

export function AddToCartButton({ slug, label }: { slug: string; label: string }) {
  const { add } = useCart();
  return (
    <button
      type="button"
      onClick={() => add(slug)}
      className="rounded-full bg-olive-700 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-olive-800"
    >
      {label}
    </button>
  );
}
