// IVA del aceite de oliva en España: tipo superreducido del 4 % (vigente desde 1/1/2025, según la AEAT).
// Verificalo con tu asesor antes de facturar: el tipo puede cambiar por ley.
export const VAT_RATE_BPS = 400; // puntos básicos: 400 = 4 %

/** Separa un importe con IVA incluido en base imponible y cuota. Todo en céntimos. */
export function splitVat(totalCents: number, rateBps = VAT_RATE_BPS) {
  const baseCents = Math.round((totalCents * 10000) / (10000 + rateBps));
  return { baseCents, taxCents: totalCents - baseCents };
}
