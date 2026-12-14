import { createCipheriv, createHmac, timingSafeEqual } from "node:crypto";
import type { Locale } from "@/lib/i18n/config";

// Pasarela de pago del banco (TPV virtual de Banco Sabadell, plataforma Redsys), modo "redirección":
//   1) La tienda crea el pedido y firma los datos de la operación (HMAC SHA256).
//   2) El navegador del cliente se envía por POST a la página de pago del banco.
//   3) El banco avisa a la tienda con una notificación firmada (servidor a servidor): ESA es la única
//      fuente de verdad para saber si un pedido está pagado (no el regreso del cliente a la web).
// Documentación: manual de integración por redirección de Redsys (pedirlo también a la oficina del banco).

export const SIGNATURE_VERSION = "HMAC_SHA256_V1";

const CURRENCY_EUR = "978";
const TRANSACTION_STANDARD_PAYMENT = "0";

// Idioma de la página del banco (códigos de Redsys). Confirmar con el banco que el catalán está activo.
const CONSUMER_LANGUAGE: Record<Locale, string> = { es: "001", ca: "003" };

const URLS = {
  test: "https://sis-t.redsys.es:25443/sis/realizarPago",
  live: "https://sis.redsys.es/sis/realizarPago",
} as const;

export type RedsysConfig = {
  merchantCode: string;
  terminal: string;
  /** Clave secreta de firma en Base64 (la entrega el banco). */
  secretKey: string;
  env: "test" | "live";
};

/** Lee la configuración del entorno. Lanza un error claro si falta algo. */
export function getRedsysConfig(): RedsysConfig {
  const merchantCode = process.env.REDSYS_MERCHANT_CODE?.trim();
  const secretKey = process.env.REDSYS_SECRET_KEY?.trim();
  const terminal = process.env.REDSYS_TERMINAL?.trim() || "1";
  const envName = process.env.REDSYS_ENV?.trim() || "test";

  if (!merchantCode || !secretKey) {
    throw new Error("Falta REDSYS_MERCHANT_CODE o REDSYS_SECRET_KEY en las variables de entorno");
  }
  if (envName !== "test" && envName !== "live") {
    throw new Error('REDSYS_ENV debe ser "test" o "live"');
  }
  if (Buffer.from(secretKey, "base64").length !== 24) {
    throw new Error("REDSYS_SECRET_KEY no tiene el formato esperado (clave Base64 de 24 bytes, 32 caracteres)");
  }
  return { merchantCode, terminal, secretKey, env: envName };
}

// ---------------------------------------------------------------------------------------------
// Número de operación
// ---------------------------------------------------------------------------------------------

/**
 * Redsys exige 4 a 12 caracteres, con los 4 primeros numéricos. Usamos el número de pedido
 * (único, correlativo) rellenado con ceros a 12 dígitos.
 */
export function orderRef(orderNumber: number): string {
  return String(orderNumber).padStart(12, "0");
}

/** Operación inversa: "000000001001" -> 1001. Devuelve null si no tiene el formato esperado. */
export function orderNumberFromRef(ref: string): number | null {
  if (!/^\d{12}$/.test(ref)) return null;
  const n = Number(ref);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

// ---------------------------------------------------------------------------------------------
// Firma
// ---------------------------------------------------------------------------------------------

/** Clave de la operación: 3DES-CBC (IV a ceros, relleno de ceros) del nº de operación con la clave secreta. */
function deriveOperationKey(secretKeyBase64: string, orderRefValue: string): Buffer {
  const key = Buffer.from(secretKeyBase64, "base64");
  const padded = Buffer.alloc(Math.ceil(orderRefValue.length / 8) * 8);
  padded.write(orderRefValue, "utf8");
  const cipher = createCipheriv("des-ede3-cbc", key, Buffer.alloc(8));
  cipher.setAutoPadding(false);
  return Buffer.concat([cipher.update(padded), cipher.final()]);
}

/** Firma (Base64 estándar) de la cadena Ds_MerchantParameters para una operación. */
export function signParameters(merchantParametersBase64: string, orderRefValue: string, secretKeyBase64: string): string {
  const opKey = deriveOperationKey(secretKeyBase64, orderRefValue);
  return createHmac("sha256", opKey).update(merchantParametersBase64).digest("base64");
}

/** Base64 URL-safe y con o sin relleno -> Base64 estándar sin relleno, para poder comparar firmas. */
function normalizeBase64(value: string): string {
  return value.replace(/-/g, "+").replace(/_/g, "/").replace(/=+$/, "");
}

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

// ---------------------------------------------------------------------------------------------
// Petición de pago
// ---------------------------------------------------------------------------------------------

export type PaymentRequest = {
  orderNumber: number;
  amountCents: number;
  lang: Locale;
  /** Texto que ve el cliente en la página del banco (se recorta a 125 caracteres). */
  description: string;
  /** Nombre del titular (opcional, ayuda al banco en la autenticación 3D Secure). */
  holderName?: string;
  siteUrl: string;
};

export type PaymentForm = {
  /** Dirección de la página de pago del banco, destino del POST. */
  url: string;
  /** Campos ocultos que hay que enviar por POST. */
  fields: { Ds_SignatureVersion: string; Ds_MerchantParameters: string; Ds_Signature: string };
};

/** JSON en ASCII puro (los caracteres no ASCII salen como \uXXXX), como hace la librería oficial. */
function asciiJson(value: unknown): string {
  return JSON.stringify(value).replace(/[\u007f-￿]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`);
}

export function buildPaymentForm(req: PaymentRequest, config: RedsysConfig): PaymentForm {
  if (!Number.isInteger(req.amountCents) || req.amountCents <= 0) {
    throw new Error("Importe de pago no válido");
  }
  const order = orderRef(req.orderNumber);
  const base = req.siteUrl.replace(/\/$/, "");

  const parameters: Record<string, string> = {
    DS_MERCHANT_AMOUNT: String(req.amountCents), // céntimos, sin separador decimal
    DS_MERCHANT_ORDER: order,
    DS_MERCHANT_MERCHANTCODE: config.merchantCode,
    DS_MERCHANT_CURRENCY: CURRENCY_EUR,
    DS_MERCHANT_TRANSACTIONTYPE: TRANSACTION_STANDARD_PAYMENT,
    DS_MERCHANT_TERMINAL: config.terminal,
    // Aviso del banco al servidor. Tiene que ser accesible desde internet por el puerto 80 o 443.
    DS_MERCHANT_MERCHANTURL: `${base}/api/redsys/notificacion`,
    DS_MERCHANT_URLOK: `${base}/${req.lang}/checkout/exito`,
    DS_MERCHANT_URLKO: `${base}/${req.lang}/carrito`,
    DS_MERCHANT_CONSUMERLANGUAGE: CONSUMER_LANGUAGE[req.lang],
    DS_MERCHANT_PRODUCTDESCRIPTION: req.description.slice(0, 125),
  };
  if (req.holderName) parameters.DS_MERCHANT_TITULAR = req.holderName.slice(0, 60);

  const merchantParameters = Buffer.from(asciiJson(parameters)).toString("base64");
  return {
    url: URLS[config.env],
    fields: {
      Ds_SignatureVersion: SIGNATURE_VERSION,
      Ds_MerchantParameters: merchantParameters,
      Ds_Signature: signParameters(merchantParameters, order, config.secretKey),
    },
  };
}

// ---------------------------------------------------------------------------------------------
// Notificación del banco
// ---------------------------------------------------------------------------------------------

/** Parámetros de la notificación, con las claves en minúsculas (el banco las envía como Ds_Order o DS_ORDER). */
export type NotificationParams = Record<string, string>;

export type NotificationResult =
  | { valid: true; params: NotificationParams }
  | { valid: false; reason: string };

/** Comprueba la firma de una notificación y devuelve sus datos. NO decide si el pago fue correcto: ver isAuthorized. */
export function verifyNotification(
  input: { version: string; merchantParameters: string; signature: string },
  config: RedsysConfig,
): NotificationResult {
  if (input.version !== SIGNATURE_VERSION) return { valid: false, reason: "versión de firma no soportada" };
  if (!input.merchantParameters || !input.signature) return { valid: false, reason: "faltan datos" };

  let decoded: unknown;
  try {
    const json = Buffer.from(normalizeBase64(input.merchantParameters), "base64").toString("utf8");
    decoded = JSON.parse(json);
  } catch {
    return { valid: false, reason: "parámetros ilegibles" };
  }
  if (!decoded || typeof decoded !== "object" || Array.isArray(decoded)) {
    return { valid: false, reason: "parámetros ilegibles" };
  }

  const params: NotificationParams = {};
  for (const [k, v] of Object.entries(decoded)) params[k.toLowerCase()] = String(v);

  const order = params.ds_order;
  if (!order) return { valid: false, reason: "sin número de operación" };

  // La firma se calcula sobre la cadena recibida tal cual, con la clave derivada del nº de operación.
  const expected = signParameters(input.merchantParameters, order, config.secretKey);
  if (!safeEqual(normalizeBase64(expected), normalizeBase64(input.signature))) {
    return { valid: false, reason: "firma incorrecta" };
  }
  if (params.ds_merchantcode && params.ds_merchantcode !== config.merchantCode) {
    return { valid: false, reason: "comercio distinto" };
  }
  return { valid: true, params };
}

/**
 * ¿La operación fue autorizada? Redsys usa Ds_Response de 0000 a 0099 para pagos autorizados.
 * Cualquier otro código (denegada, error, cancelada) NO es un pago.
 */
export function isAuthorized(params: NotificationParams): boolean {
  const response = params.ds_response;
  if (!response || !/^\d{1,4}$/.test(response)) return false;
  const code = Number(response);
  if (code < 0 || code > 99) return false;
  if (params.ds_currency && params.ds_currency !== CURRENCY_EUR) return false;
  if (params.ds_transactiontype && params.ds_transactiontype !== TRANSACTION_STANDARD_PAYMENT) return false;
  return true;
}

/** Importe notificado en céntimos, o null si no es un entero válido. */
export function notifiedAmountCents(params: NotificationParams): number | null {
  const raw = params.ds_amount;
  return raw && /^\d+$/.test(raw) ? Number(raw) : null;
}
