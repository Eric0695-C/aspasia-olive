// Tarifas de envío (Península). Importes en céntimos, IVA incluido. Ahora mismo NO hay envío gratis (ver más abajo).
// Pendiente: Baleares, Canarias, Ceuta y Melilla (tarifas y régimen de IVA distintos).
//
// Cómo se fijó (Correos Express Paq Ecommerce, tarifas reales de Envia desde Sant Feliu de Guíxols, diciembre 2026):
//  - Envia devuelve el precio CON 21 % de IVA. Como empresa con IVA se deduce, el coste real es el precio / 1,21.
//  - Lo que cobramos al cliente lleva el 4 % del aceite (el transporte sigue el tipo de lo que se vende): ingreso neto = precio / 1,04.
//  - Correos Express factura por tramos de peso del paquete: hasta 5 kg, de 5 a 10 kg, de 10 a 15 kg...
//  - 31 provincias cuestan 4,3–5,3 € netos (hasta 5 kg); 15 provincias (Andalucía, Galicia, Asturias y Extremadura)
//    cuestan 6,5–7,4 € netos. Con 5,95 € y 7,95 € no se pierde dinero en ningún destino hasta 5 kg.
// Si Envia cambia sus precios, ejecuta `npm run envia:margen` para ver el margen real de cada provincia.

// Envío gratis a partir de este importe (céntimos). null = DESACTIVADO (de momento no se ofrece; antes era 5000 = 50 €).
// Si se reactiva, hay que volver a mostrarlo en la web (barra superior, ventajas de la portada, minicarrito) y en las condiciones.
export const FREE_SHIPPING_FROM_CENTS: number | null = null;

/** Tarifa general (hasta 5 kg de paquete). */
export const SHIPPING_BASE_CENTS = 595;
/** Tarifa para las provincias lejanas (Andalucía, Galicia, Asturias y Extremadura). */
export const SHIPPING_FAR_CENTS = 795;
/** Suma por cada tramo adicional de 5 kg (o fracción) del paquete por encima de los primeros 5 kg. */
export const SHIPPING_STEP_CENTS = 250;
export const SHIPPING_STEP_GRAMS = 5000;

/** Peso estimado de caja y relleno por paquete (g). ESTIMADO: pesar un paquete real y corregirlo. */
export const PACKAGING_GRAMS = 500;

// Prefijos de código postal de las provincias lejanas: Almería, Badajoz, Cáceres, Cádiz, Córdoba, A Coruña, Granada,
// Huelva, Jaén, Lugo, Málaga, Ourense, Asturias, Pontevedra y Sevilla.
const FAR_POSTAL_PREFIXES = new Set(["04", "06", "10", "11", "14", "15", "18", "21", "23", "27", "29", "32", "33", "36", "41"]);

export function isFarZone(postalCode: string | undefined): boolean {
  return !!postalCode && /^\d{5}$/.test(postalCode) && FAR_POSTAL_PREFIXES.has(postalCode.slice(0, 2));
}

/** Peso real del paquete: productos + caja y relleno. Es el que se declara en la etiqueta. */
export function parcelWeightGrams(productsGrams: number): number {
  return productsGrams + PACKAGING_GRAMS;
}

/**
 * Gastos de envío de un pedido. `weightGrams` es el peso de los productos (la caja se suma aquí).
 * Sin código postal (minicarrito, o mientras se escribe) devuelve la tarifa general: el importe definitivo
 * lo fija el código postal y se calcula igual en el navegador y en el servidor.
 */
export function shippingCents(subtotalCents: number, weightGrams: number, postalCode?: string): number {
  if (FREE_SHIPPING_FROM_CENTS !== null && subtotalCents >= FREE_SHIPPING_FROM_CENTS) return 0;
  const extraSteps = Math.max(0, Math.ceil(parcelWeightGrams(weightGrams) / SHIPPING_STEP_GRAMS) - 1);
  return (isFarZone(postalCode) ? SHIPPING_FAR_CENTS : SHIPPING_BASE_CENTS) + extraSteps * SHIPPING_STEP_CENTS;
}

// Paquete tipo para las etiquetas de Envia. TODO: medir la caja real (y distinguir la caja de 2 L del resto de formatos).
export const SHIPPING_PARCEL = {
  content: "Aceite de oliva virgen extra",
  dimensionsCm: { length: 30, width: 20, height: 15 },
} as const;
