// Tarifas de envío (Península). Importes en céntimos, IVA incluido.
// Pendiente: Baleares, Canarias, Ceuta y Melilla (tarifas y régimen de IVA distintos).

export const FREE_SHIPPING_FROM_CENTS = 5000; // envío gratis desde 50 €
export const SHIPPING_BASE_CENTS = 495;
export const SHIPPING_PER_EXTRA_KG_CENTS = 120; // por cada kg por encima de 5 kg

export function shippingCents(subtotalCents: number, weightGrams: number): number {
  if (subtotalCents >= FREE_SHIPPING_FROM_CENTS) return 0;
  const extraKg = Math.max(0, Math.ceil(weightGrams / 1000) - 5);
  return SHIPPING_BASE_CENTS + extraKg * SHIPPING_PER_EXTRA_KG_CENTS;
}

// Paquete tipo para las etiquetas de Envia. TODO: medir la caja real (y distinguir la caja de 2 L del resto de formatos).
export const SHIPPING_PARCEL = {
  content: "Aceite de oliva virgen extra",
  dimensionsCm: { length: 30, width: 20, height: 15 },
} as const;
