"use client";

import Link from "next/link";
import { useCart } from "@/lib/cart-store";
import type { Locale } from "@/lib/i18n/config";

export function AddToCartButton({
  slug,
  label,
  lang,
  buyNowLabel,
  align = "start",
  soldOut = false,
  soldOutLabel,
}: {
  slug: string;
  label: string;
  lang: Locale;
  /** Texto de "Comprar ahora": añade el producto y lleva al carrito con el formulario de datos listo. */
  buyNowLabel: string;
  /** "end": botones apilados, del mismo ancho y pegados a la derecha (tarjetas de la portada). */
  align?: "start" | "end";
  /** Sin unidades: los botones quedan desactivados y muestran soldOutLabel. */
  soldOut?: boolean;
  soldOutLabel?: string;
}) {
  const { add, ensure } = useCart();
  return (
    <div className={align === "end" ? "flex w-full flex-col gap-2" : "flex flex-wrap gap-2"}>
      <button
        type="button"
        disabled={soldOut}
        onClick={() => add(slug)}
        className="rounded-full bg-olive-700 px-5 py-2.5 text-center text-sm font-medium text-white transition hover:bg-olive-800 disabled:cursor-not-allowed disabled:bg-black/20 disabled:text-black/50 disabled:hover:bg-black/20"
      >
        {soldOut ? (soldOutLabel ?? label) : label}
      </button>
      {!soldOut && (
        <Link
          href={`/${lang}/carrito`}
          onClick={() => ensure(slug)}
          className="rounded-full border border-olive-700 px-5 py-2.5 text-center text-sm font-medium text-olive-700 transition hover:bg-olive-700 hover:text-white"
        >
          {buyNowLabel}
        </Link>
      )}
    </div>
  );
}
