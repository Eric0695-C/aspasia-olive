import type { Customer } from "@/lib/db/orders";
import type { Dictionary } from "@/lib/i18n/es";

// Validación de los datos del cliente. El banco no recoge dirección ni email, así que los pide la tienda.
// SIEMPRE se valida en el servidor (la del navegador es solo comodidad).

// Prefijos de código postal fuera de la España peninsular: Baleares (07), Las Palmas (35),
// Santa Cruz de Tenerife (38), Ceuta (51) y Melilla (52). Tienen otras tarifas y otro régimen de IVA.
const NON_PENINSULAR_PREFIXES = new Set(["07", "35", "38", "51", "52"]);

export type CustomerResult = { ok: true; customer: Customer } | { ok: false; error: string };

const text = (v: unknown, max: number): string =>
  typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "";

export function parseCustomer(raw: unknown, messages: Dictionary["api"]["customer"]): CustomerResult {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;

  const name = text(r.name, 100);
  const email = text(r.email, 254).toLowerCase();
  const phone = text(r.phone, 25);
  const line1 = text(r.line1, 120);
  const line2 = text(r.line2, 120);
  const city = text(r.city, 80);
  const state = text(r.state, 80);
  const postalCode = text(r.postalCode, 5);

  // Se pide nombre y apellidos: al menos dos palabras.
  if (name.split(" ").length < 2 || name.length < 4) return { ok: false, error: messages.name };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { ok: false, error: messages.email };
  const phoneDigits = phone.replace(/\D/g, "");
  if (!/^[+\d][\d\s().-]*$/.test(phone) || phoneDigits.length < 9 || phoneDigits.length > 15) {
    return { ok: false, error: messages.phone };
  }
  if (line1.length < 5) return { ok: false, error: messages.address };
  if (!/^(0[1-9]|[1-4]\d|5[0-2])\d{3}$/.test(postalCode)) return { ok: false, error: messages.postalCode };
  if (NON_PENINSULAR_PREFIXES.has(postalCode.slice(0, 2))) return { ok: false, error: messages.peninsulaOnly };
  if (city.length < 2) return { ok: false, error: messages.city };
  if (state.length < 2) return { ok: false, error: messages.province };

  return {
    ok: true,
    customer: { name, email, phone, line1, line2: line2 || undefined, city, state, postalCode, country: "ES" },
  };
}
