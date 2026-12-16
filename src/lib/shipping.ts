// Tarifas de envío (Península). Importes en céntimos, IVA incluido. Ahora mismo NO hay envío gratis (ver más abajo).
// Pendiente: Baleares, Canarias, Ceuta y Melilla (tarifas y régimen de IVA distintos).

// Envío gratis a partir de este importe (céntimos). null = DESACTIVADO (de momento no se ofrece; antes era 5000 = 50 €).
// Si se reactiva, hay que volver a mostrarlo en la web (barra superior, ventajas de la portada, minicarrito) y en las condiciones.
export const FREE_SHIPPING_FROM_CENTS: number | null = null;
export const SHIPPING_BASE_CENTS = 495;
export const SHIPPING_PER_EXTRA_KG_CENTS = 120; // por cada kg por encima de 5 kg

export function shippingCents(subtotalCents: number, weightGrams: number): number {
  if (FREE_SHIPPING_FROM_CENTS !== null && subtotalCents >= FREE_SHIPPING_FROM_CENTS) return 0;
  const extraKg = Math.max(0, Math.ceil(weightGrams / 1000) - 5);
  return SHIPPING_BASE_CENTS + extraKg * SHIPPING_PER_EXTRA_KG_CENTS;
}

// Paquete tipo para las etiquetas de Envia. TODO: medir la caja real (y distinguir la caja de 2 L del resto de formatos).
export const SHIPPING_PARCEL = {
  content: "Aceite de oliva virgen extra",
  dimensionsCm: { length: 30, width: 20, height: 15 },
} as const;
