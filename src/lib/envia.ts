// Integración con Envia.com (plataforma de envíos): genera la etiqueta del transportista desde el panel de administración.
// Documentación: https://docs.envia.com  (API de envíos: /ship/rate, /ship/generate, /ship/generaltrack, /ship/cancel).
//
// OJO, sin verificar contra una cuenta real: todos los ejemplos de su documentación son de México. Los códigos de
// transportista y servicio para España (ENVIA_CARRIER / ENVIA_SERVICE) hay que sacarlos del propio API con
// `npm run envia:probar` en cuanto exista una cuenta de pruebas.

import { SHIPPING_PARCEL } from "@/lib/shipping";

export type EnviaConfig = {
  token: string;
  env: "test" | "live";
  /** Código de transportista de Envia tal cual lo devuelve su API, respetando mayúsculas (ej. "seur", "correosExpress"). */
  carrier: string;
  /** Código de servicio de ese transportista. */
  service: string;
  shippingApi: string;
  queriesApi: string;
};

const HOSTS = {
  test: { shippingApi: "https://api-test.envia.com", queriesApi: "https://queries.test.envia.com" },
  live: { shippingApi: "https://api.envia.com", queriesApi: "https://queries.envia.com" },
} as const;

/** Configuración de Envia, o null si no está configurada del todo (entonces el panel sigue en modo manual). */
export function getEnviaConfig(): EnviaConfig | null {
  const token = process.env.ENVIA_API_KEY?.trim();
  const carrier = process.env.ENVIA_CARRIER?.trim();
  const service = process.env.ENVIA_SERVICE?.trim();
  const envName = process.env.ENVIA_ENV?.trim() || "test";
  if (!token || !carrier || !service) return null;
  if (envName !== "test" && envName !== "live") throw new Error('ENVIA_ENV debe ser "test" o "live"');
  return buildEnviaConfig({ token, env: envName, carrier, service });
}

export function buildEnviaConfig(c: Pick<EnviaConfig, "token" | "env" | "carrier" | "service">): EnviaConfig {
  return { ...c, ...HOSTS[c.env] };
}

// ---------------------------------------------------------------------------------------------
// Direcciones
// ---------------------------------------------------------------------------------------------

/** Código de provincia (ISO 3166-2:ES, el que usa Envia en su catálogo de estados) a partir del prefijo del código postal. */
const PROVINCE_BY_POSTAL_PREFIX: Record<string, string> = {
  "01": "VI", "02": "AB", "03": "A", "04": "AL", "05": "AV", "06": "BA", "07": "PM", "08": "B", "09": "BU", "10": "CC",
  "11": "CA", "12": "CS", "13": "CR", "14": "CO", "15": "C", "16": "CU", "17": "GI", "18": "GR", "19": "GU", "20": "SS",
  "21": "H", "22": "HU", "23": "J", "24": "LE", "25": "L", "26": "LO", "27": "LU", "28": "M", "29": "MA", "30": "MU",
  "31": "NA", "32": "OR", "33": "O", "34": "P", "35": "GC", "36": "PO", "37": "SA", "38": "TF", "39": "S", "40": "SG",
  "41": "SE", "42": "SO", "43": "T", "44": "TE", "45": "TO", "46": "V", "47": "VA", "48": "BI", "49": "ZA", "50": "Z",
  "51": "CE", "52": "ML",
};

export const PROVINCE_CODES = Object.values(PROVINCE_BY_POSTAL_PREFIX);

export function provinceCode(postalCode: string): string | null {
  return /^\d{5}$/.test(postalCode) ? (PROVINCE_BY_POSTAL_PREFIX[postalCode.slice(0, 2)] ?? null) : null;
}

/**
 * Separa "Calle Mayor 12, 3º B" en calle y número, porque Envia pide `number` aparte ("S/N" si no hay).
 * Lo que sobra (piso, puerta) se queda en la calle para que salga en la etiqueta.
 */
export function splitStreet(line1: string, line2?: string | null): { street: string; number: string } {
  const extra = line2?.trim();
  const m = /^(.+?)[,\s]+(\d{1,4}[A-Za-z]?)\b[\s,]*(.*)$/.exec(line1.trim());
  if (!m) {
    // Sin número en la calle: si el segundo campo empieza por un número ("55", "55, 2º B"), es el número de la calle.
    // Un piso como "3º B" no cuenta (lleva º/ª detrás del número).
    const n = extra ? /^(\d{1,4}[A-Za-z]?)\b(?![ºª°])[\s,]*(.*)$/.exec(extra) : null;
    if (n) return { street: [line1.trim(), n[2]?.trim()].filter(Boolean).join(", "), number: n[1] };
    return { street: [line1.trim(), extra].filter(Boolean).join(", "), number: "S/N" };
  }
  const rest = [m[3]?.trim(), extra].filter(Boolean).join(", ");
  return { street: rest ? `${m[1].trim()}, ${rest}` : m[1].trim(), number: m[2] };
}

/** Teléfono: sin espacios y con prefijo +34 si es un móvil o fijo español de 9 cifras. */
export function normalizePhone(phone: string): string {
  const compact = phone.replace(/[\s().-]/g, "");
  return /^\d{9}$/.test(compact) ? `+34${compact}` : compact;
}

export type EnviaAddress = {
  name: string;
  phone: string;
  street: string;
  number: string;
  city: string;
  state: string;
  country: "ES";
  postalCode: string;
};

export type ShipOrigin = { name: string; phone: string; street: string; number: string; city: string; postalCode: string };

export type ShipDestination = {
  name: string;
  phone: string;
  line1: string;
  line2?: string | null;
  city: string;
  postalCode: string;
};

export function originAddress(o: ShipOrigin): EnviaAddress {
  const state = provinceCode(o.postalCode);
  if (!state) throw new Error(`Código postal del remitente no válido: ${o.postalCode}`);
  return { ...o, phone: normalizePhone(o.phone), state, country: "ES" };
}

export function destinationAddress(d: ShipDestination): EnviaAddress {
  const state = provinceCode(d.postalCode);
  if (!state) throw new Error(`Código postal del destinatario no válido: ${d.postalCode}`);
  const { street, number } = splitStreet(d.line1, d.line2);
  return {
    name: d.name,
    phone: normalizePhone(d.phone),
    street,
    number,
    city: d.city,
    state,
    country: "ES",
    postalCode: d.postalCode,
  };
}

// ---------------------------------------------------------------------------------------------
// Petición
// ---------------------------------------------------------------------------------------------

export type ShipmentInput = {
  origin: EnviaAddress;
  destination: EnviaAddress;
  /** Peso total en gramos. */
  weightGrams: number;
  /** Valor de la mercancía en céntimos (para el seguro/valor declarado). */
  declaredValueCents: number;
};

export function buildShipmentRequest(input: ShipmentInput, config: Pick<EnviaConfig, "carrier" | "service">) {
  const weightKg = Math.max(0.1, Math.ceil(input.weightGrams / 100) / 10);
  return {
    origin: input.origin,
    destination: input.destination,
    packages: [
      {
        type: "box",
        content: SHIPPING_PARCEL.content,
        amount: 1,
        declaredValue: Number((input.declaredValueCents / 100).toFixed(2)),
        lengthUnit: "CM",
        weightUnit: "KG",
        weight: weightKg,
        dimensions: { ...SHIPPING_PARCEL.dimensionsCm },
      },
    ],
    shipment: { type: 1, carrier: config.carrier, service: config.service },
    settings: { printFormat: "PDF", printSize: "STOCK_4X6", currency: "EUR" },
  };
}

/** Igual que el envío, pero para presupuestos: sin opciones de impresión (no hacen falta y el API no las pide). */
export function buildRateRequest(input: ShipmentInput, config: Pick<EnviaConfig, "carrier" | "service">) {
  return { ...buildShipmentRequest(input, config), settings: { currency: "EUR" } };
}

// ---------------------------------------------------------------------------------------------
// Llamadas al API
// ---------------------------------------------------------------------------------------------

export class EnviaError extends Error {
  constructor(
    message: string,
    readonly code?: string | number,
  ) {
    super(message);
    this.name = "EnviaError";
  }
}

/** Códigos de error de Envia (docs.envia.com/docs/errors-shipping-api) con un mensaje claro para quien administra la tienda. */
const FRIENDLY_ERRORS: Record<string, string> = {
  "1110": "No hay saldo suficiente en la cuenta de Envia: recárgala y vuelve a intentarlo.",
  "1102": "El transportista configurado no cubre esa dirección.",
  "1125": "El transportista configurado no cubre esa dirección.",
  "1101": "El transportista configurado (ENVIA_CARRIER) no existe en Envia. Revisa con `npm run envia:probar`.",
  "1130": "Ya hay una recogida pedida para ese transportista y ese día. Elige otro día o cancélala en el panel de Envia.",
  "1131": "Envia no encuentra paquetes con etiqueta esperando en esa dirección para ese transportista.",
  "1140": "El servicio configurado (ENVIA_SERVICE) no existe para ese transportista. Revisa con `npm run envia:probar`.",
};

/**
 * El API de envíos responde 200 también en los fallos: hay que mirar `meta === "error"`.
 * `charges`: la llamada puede COBRAR (generar etiqueta). Si no sabemos qué pasó (tiempo agotado, respuesta rara),
 * la etiqueta pudo crearse igualmente, así que se avisa de comprobarlo en Envia antes de reintentar.
 */
async function call(
  config: EnviaConfig,
  base: string,
  path: string,
  init?: { body?: unknown; charges?: boolean; thing?: string },
): Promise<unknown> {
  const uncertain = (why: string) =>
    new EnviaError(
      init?.charges
        ? init.thing
          ? `${why} Puede que Envia SÍ haya registrado ${init.thing}: compruébalo en su panel antes de volver a intentarlo.`
          : `${why} Puede que Envia SÍ haya creado (y cobrado) la etiqueta: compruébalo en su panel (Envíos) antes de volver a intentarlo.`
        : why,
      "UNCERTAIN",
    );
  let res: Response;
  try {
    res = await fetch(`${base}${path}`, {
      method: init?.body === undefined ? "GET" : "POST",
      headers: { authorization: `Bearer ${config.token}`, "content-type": "application/json" },
      body: init?.body === undefined ? undefined : JSON.stringify(init.body),
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw uncertain("No se obtuvo respuesta de Envia (sin conexión o tiempo agotado).");
  }
  const raw = await res.text();
  if (res.status === 401) throw new EnviaError("Envia rechazó la clave (ENVIA_API_KEY). ¿Es de este entorno (test/live)?", 401);
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    throw uncertain(`Respuesta no válida de Envia (HTTP ${res.status}): ${raw.slice(0, 120)}.`);
  }
  const body = json as { meta?: string; error?: { code?: string | number; message?: string; description?: string } };
  if (body?.meta === "error" || !res.ok) {
    const e = body?.error;
    const detail = FRIENDLY_ERRORS[String(e?.code)] ?? e?.message ?? e?.description ?? JSON.stringify(json).slice(0, 200);
    throw new EnviaError(`Envia: ${detail}`, e?.code);
  }
  // Sin `meta` (excepción no controlada del API, p. ej. {"code":400,"message":"Unmanaged exception..."}): es un fallo.
  if (body?.meta === undefined && Array.isArray((json as { data?: unknown }).data) === false) {
    throw uncertain(`Respuesta inesperada de Envia: ${raw.slice(0, 120)}.`);
  }
  return json;
}

export type GeneratedLabel = {
  carrier: string;
  service: string;
  trackingNumber: string;
  labelUrl: string;
  trackUrl?: string;
  totalPrice?: number;
  currency?: string;
};

/** Genera la etiqueta (esto COBRA el envío en la cuenta de Envia). */
export async function generateLabel(config: EnviaConfig, input: ShipmentInput): Promise<GeneratedLabel> {
  const json = (await call(config, config.shippingApi, "/ship/generate/", {
    body: buildShipmentRequest(input, config),
    charges: true,
  })) as { data?: Array<Record<string, unknown>> };

  const first = json.data?.[0];
  const trackingNumber = typeof first?.trackingNumber === "string" ? first.trackingNumber : "";
  const labelUrl = typeof first?.label === "string" ? first.label : "";
  if (!trackingNumber || !labelUrl) {
    throw new EnviaError(
      "Envia no devolvió número de seguimiento o etiqueta. Puede que la etiqueta sí se haya creado y cobrado: compruébalo en el panel de Envia (Envíos) antes de volver a intentarlo.",
      "UNCERTAIN",
    );
  }
  return {
    carrier: typeof first?.carrier === "string" ? first.carrier : config.carrier,
    service: typeof first?.service === "string" ? first.service : config.service,
    trackingNumber,
    labelUrl,
    trackUrl: typeof first?.trackUrl === "string" ? first.trackUrl : undefined,
    totalPrice: typeof first?.totalPrice === "number" ? first.totalPrice : undefined,
    currency: typeof first?.currency === "string" ? first.currency : undefined,
  };
}

// ---------------------------------------------------------------------------------------------
// Recogida: el transportista pasa a por los paquetes ya etiquetados (Correos Express: acción `pickup`, llamada aparte
// DESPUÉS de generar las etiquetas; no se puede pedir al generarlas). Una sola recogida por transportista y día.
// ---------------------------------------------------------------------------------------------

export type PickupInput = {
  origin: EnviaAddress;
  /** Día de la recogida, AAAA-MM-DD. */
  date: string;
  /** Franja horaria (horas enteras, 0-23). */
  timeFrom: number;
  timeTo: number;
  /** Peso total de todos los paquetes, en gramos. */
  totalWeightGrams: number;
  trackingNumbers: string[];
  instructions?: string;
};

export function buildPickupRequest(input: PickupInput, config: Pick<EnviaConfig, "carrier">) {
  return {
    origin: input.origin,
    shipment: {
      type: 1,
      carrier: config.carrier,
      pickup: {
        weightUnit: "KG",
        totalWeight: Math.max(0.1, Math.ceil(input.totalWeightGrams / 100) / 10),
        totalPackages: input.trackingNumbers.length,
        date: input.date,
        timeFrom: input.timeFrom,
        timeTo: input.timeTo,
        carrier: config.carrier,
        instructions: (input.instructions ?? "").slice(0, 200),
        trackingNumbers: input.trackingNumbers,
      },
    },
  };
}

export type ScheduledPickup = { confirmation: string; date: string; fee?: number };

/** Lee la confirmación de la respuesta. La documentación de Envia muestra dos formas (lista u objeto; `pickupNumber` o `confirmation`). */
export function parsePickupResponse(json: unknown): ScheduledPickup | null {
  const data = (json as { data?: unknown })?.data;
  const first = (Array.isArray(data) ? data[0] : data) as Record<string, unknown> | undefined;
  if (!first || typeof first !== "object") return null;
  const raw = first.pickupNumber ?? first.confirmation ?? first.confirmationNumber ?? first.id;
  const confirmation = typeof raw === "string" || typeof raw === "number" ? String(raw).trim() : "";
  if (!confirmation) return null;
  const date = String(first.pickupDate ?? first.date ?? "");
  const fee = typeof first.pickupFee === "number" ? first.pickupFee : undefined;
  return { confirmation, date, fee };
}

/** Pide la recogida (puede tener coste en la cuenta de Envia según el transportista). */
export async function schedulePickup(config: EnviaConfig, input: PickupInput): Promise<ScheduledPickup> {
  const json = await call(config, config.shippingApi, "/ship/pickup/", {
    body: buildPickupRequest(input, config),
    charges: true,
    thing: "la recogida",
  });
  const parsed = parsePickupResponse(json);
  if (!parsed) {
    throw new EnviaError(
      "Envia respondió sin número de confirmación de la recogida. Puede que SÍ se haya pedido: compruébalo en el panel de Envia (Recogidas) antes de volver a intentarlo.",
      "UNCERTAIN",
    );
  }
  return { ...parsed, date: parsed.date || input.date };
}

/** Presupuesto de un envío con el transportista configurado (no cobra nada). */
export async function rateShipment(config: EnviaConfig, input: ShipmentInput) {
  const json = (await call(config, config.shippingApi, "/ship/rate/", {
    body: buildRateRequest(input, config),
  })) as { data?: Array<Record<string, unknown>> };
  return json.data ?? [];
}

/** Transportistas y servicios habilitados en tu cuenta para envíos nacionales desde España. */
export async function listCarriers(config: EnviaConfig) {
  const json = (await call(config, config.queriesApi, "/available-carrier/ES/0/1")) as {
    data?: Array<{ name?: string; description?: string; services?: unknown }>;
  };
  return json.data ?? [];
}
