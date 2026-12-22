// Texto y estado que se muestran en la tienda según las unidades disponibles.

/** Unidades disponibles hasta las que se avisa de que quedan pocas. */
export const LOW_STOCK_FROM = 10;

type StockTexts = { inStock: string; lowStockOne: string; lowStock: string; soldOut: string };

/** units === undefined: no se pudo leer el stock (no se muestra nada y el botón sigue activo; se vuelve a comprobar al pagar). */
export function stockDisplay(units: number | undefined, t: StockTexts) {
  if (units === undefined) return { text: null, tone: "ok" as const, soldOut: false };
  if (units <= 0) return { text: t.soldOut, tone: "soldOut" as const, soldOut: true };
  if (units === 1) return { text: t.lowStockOne, tone: "low" as const, soldOut: false };
  if (units <= LOW_STOCK_FROM) return { text: t.lowStock.replace("{n}", String(units)), tone: "low" as const, soldOut: false };
  return { text: t.inStock, tone: "ok" as const, soldOut: false };
}
