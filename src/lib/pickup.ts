// Reglas de la recogida de paquetes por el transportista (Correos Express vía Envia). Sin base de datos ni red: se puede probar suelta.
//
// OJO: Envia no publica el horario de corte ni el plazo mínimo para Correos Express. Por prudencia solo se deja pedir
// a partir del siguiente día laborable (nunca el mismo día), de lunes a viernes y con un máximo de 14 días de antelación.

export const PICKUP_WINDOWS = [
  { value: "9-14", label: "Mañana (9:00 a 14:00)", from: 9, to: 14 },
  { value: "9-18", label: "Todo el día (9:00 a 18:00)", from: 9, to: 18 },
  { value: "14-18", label: "Tarde (14:00 a 18:00)", from: 14, to: 18 },
] as const;

export function parsePickupWindow(value: string) {
  return PICKUP_WINDOWS.find((w) => w.value === value) ?? null;
}

const MADRID_DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" });

/** Hoy en Madrid, AAAA-MM-DD. */
export function madridToday(now: Date = new Date()): string {
  return MADRID_DAY.format(now);
}

const toUtcDay = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};
const fromUtcDay = (d: Date) => d.toISOString().slice(0, 10);
const isWeekend = (d: Date) => d.getUTCDay() === 0 || d.getUTCDay() === 6;

/** El siguiente día laborable (lunes a viernes) después de hoy. */
export function nextPickupDay(now: Date = new Date()): string {
  const d = toUtcDay(madridToday(now));
  do d.setUTCDate(d.getUTCDate() + 1);
  while (isWeekend(d));
  return fromUtcDay(d);
}

/** Texto de error si el día no se puede pedir, o null si vale. */
export function pickupDateError(date: string, now: Date = new Date()): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return "Elige un día para la recogida.";
  const d = toUtcDay(date);
  if (Number.isNaN(d.getTime()) || fromUtcDay(d) !== date) return "El día no es válido.";
  if (isWeekend(d)) return "Correos Express recoge de lunes a viernes: elige un día laborable.";
  if (date < nextPickupDay(now)) return "Pide la recogida a partir del siguiente día laborable (el mismo día no se garantiza).";
  const max = toUtcDay(madridToday(now));
  max.setUTCDate(max.getUTCDate() + 14);
  if (d > max) return "Solo se puede pedir con 14 días de antelación como máximo.";
  return null;
}

/** AAAA-MM-DD → "lun 12/05/2026" para mostrar. */
export function formatPickupDay(iso: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  const d = toUtcDay(iso);
  return new Intl.DateTimeFormat("es-ES", { timeZone: "UTC", weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" }).format(d);
}
