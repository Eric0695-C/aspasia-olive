import { cache, Suspense } from "react";
import { connection } from "next/server";
import { AddToCartButton } from "@/components/AddToCartButton";
import { getDb } from "@/lib/db";
import { getStock, type Database } from "@/lib/db/orders";
import { getDictionary, type Locale } from "@/lib/i18n";
import { products } from "@/lib/products";
import { stockDisplay } from "@/lib/stock-label";

/** Stock de todos los productos, una sola consulta por petición (la comparten las tarjetas de la portada). */
const loadStock = cache(async (): Promise<Map<string, number> | null> => {
  try {
    return await getStock(getDb() as unknown as Database, products.map((p) => p.slug));
  } catch (err) {
    // Si la base falla, la tienda sigue mostrándose; el stock real se vuelve a comprobar al pagar.
    console.error("No se pudo leer el stock", err);
    return null;
  }
});

async function StockBuyInner({ slug, lang, align }: { slug: string; lang: Locale; align: "start" | "end" }) {
  await connection(); // el stock cambia en vivo: se lee en cada visita, no al compilar
  const t = getDictionary(lang).common;
  const stock = await loadStock();
  const { text, tone, soldOut } = stockDisplay(stock?.get(slug), t);
  const color = { ok: "text-olive-700", low: "text-amber-700", soldOut: "text-red-700" }[tone];
  return (
    <div className={`flex flex-col gap-2 ${align === "end" ? "items-stretch sm:text-right" : "items-start"}`}>
      {text && <p className={`text-xs font-medium ${color}`}>{text}</p>}
      <AddToCartButton slug={slug} label={t.addToCart} lang={lang} buyNowLabel={t.buyNow} align={align} soldOut={soldOut} soldOutLabel={t.soldOut} />
    </div>
  );
}

/** Botón de compra con el stock en vivo: "En stock", "Quedan N unidades" o "Agotado" (botón desactivado). */
export function StockBuy({ slug, lang, align = "start" }: { slug: string; lang: Locale; align?: "start" | "end" }) {
  const t = getDictionary(lang).common;
  return (
    <Suspense fallback={<AddToCartButton slug={slug} label={t.addToCart} lang={lang} buyNowLabel={t.buyNow} align={align} />}>
      <StockBuyInner slug={slug} lang={lang} align={align} />
    </Suspense>
  );
}
