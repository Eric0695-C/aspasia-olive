// Texto y estado que se muestran en la tienda según las unidades disponibles: "En stock" o "Agotado", nunca la cifra.

/** Unidades disponibles hasta las que el panel de administración avisa de que quedan pocas (la tienda no muestra cifras). */
export const LOW_STOCK_FROM = 10;

type StockTexts = { inStock: string; soldOut: string };

/** units === undefined: no se pudo leer el stock (no se muestra nada y el botón sigue activo; se vuelve a comprobar al pagar). */
export function stockDisplay(units: number | undefined, t: StockTexts) {
  if (units === undefined) return { text: null, tone: "ok" as const, soldOut: false };
  if (units <= 0) return { text: t.soldOut, tone: "soldOut" as const, soldOut: true };
  return { text: t.inStock, tone: "ok" as const, soldOut: false };
}
