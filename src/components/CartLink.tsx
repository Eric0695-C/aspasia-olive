"use client";

import Link from "next/link";
import { useCart } from "@/lib/cart-store";
import type { Locale } from "@/lib/i18n/config";

export function CartLink({ lang, label }: { lang: Locale; label: string }) {
  const { count } = useCart();
  return (
    <Link href={`/${lang}/carrito`} className="text-sm font-medium hover:underline">
      {label}
      {count > 0 ? ` (${count})` : ""}
    </Link>
  );
}
