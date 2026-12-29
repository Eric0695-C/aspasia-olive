import { createHash } from "node:crypto";
import { claimPickup, confirmPickup, getOrderDetail, listPickupCandidates, markShipped, releasePickup } from "@/lib/db/admin";
import type { Database } from "@/lib/db/orders";
import { getOrderWithItems } from "@/lib/db/orders";
import { sendEmail } from "@/lib/email";
import { renderShippedEmail } from "@/lib/email-templates";
import {
  destinationAddress,
  generateLabel,
  getEnviaConfig,
  EnviaError,
  originAddress,
  rateShipment,
  schedulePickup,
  type EnviaConfig,
  type ShipmentInput,
} from "@/lib/envia";
import { getProduct } from "@/lib/products";
import { parcelWeightGrams } from "@/lib/shipping";
import { getShippingOrigin } from "@/lib/site";

// Lógica de envío compartida por el panel de administración (src/app/admin) y por el script `npm run pedidos`.

/** Datos del envío de un pedido: origen (la finca), destino, peso del paquete (productos + caja) y valor declarado de la mercancía. */
export function shipmentInputForOrder(
  order: {
    name: string | null;
    phone: string | null;
    shipLine1: string | null;
    shipLine2: string | null;
    shipCity: string | null;
    shipPostalCode: string | null;
    subtotalCents: number;
  },
  items: { productSlug: string; quantity: number }[],
): ShipmentInput {
  const weightGrams = parcelWeightGrams(
    items.reduce((sum, i) => sum + (getProduct(i.productSlug)?.weightGrams ?? 0) * i.quantity, 0),
  );
  return {
    origin: originAddress(getShippingOrigin()),
    destination: destinationAddress({
      name: order.name ?? "",
      phone: order.phone ?? "",
      line1: order.shipLine1 ?? "",
      line2: order.shipLine2,
      city: order.shipCity ?? "",
      postalCode: order.shipPostalCode ?? "",
    }),
    weightGrams,
    declaredValueCents: order.subtotalCents,
  };
}

/** Avisa al cliente de que su pedido salió. Devuelve false si el email falló (el pedido ya quedó marcado como enviado). */
export async function notifyShipped(
  db: Database,
  orderId: string,
  carrier: string,
  trackingNumber: string,
): Promise<boolean> {
  const data = await getOrderWithItems(db, orderId);
  if (!data?.order.email) return true;
  try {
    await sendEmail({
      to: data.order.email,
      email: renderShippedEmail(data.order, { carrier, trackingNumber }),
      // Una clave por combinación transportista+seguimiento: reintentar no duplica y corregir el dato sí reenvía.
      idempotencyKey: `order-shipped/${orderId}/${createHash("sha256")
        .update(`${carrier}\n${trackingNumber}`)
        .digest("hex")
        .slice(0, 16)}`,
    });
    return true;
  } catch (err) {
    console.error("No se pudo enviar el email de envío", orderId, err);
    return false;
  }
}

// ---------------------------------------------------------------------------------------------
// Etiquetas con Envia (script `npm run pedidos` y mini panel local `npm run panel`)
// ---------------------------------------------------------------------------------------------

export type LabelPlan =
  | {
      ok: true;
      orderId: string;
      order: NonNullable<Awaited<ReturnType<typeof getOrderDetail>>>["order"];
      config: EnviaConfig;
      input: ShipmentInput;
    }
  | { ok: false; error: string };

/**
 * Comprueba que se puede generar la etiqueta de un pedido y prepara los datos (no llama a Envia ni cobra nada).
 * Se niega si no está pagado, si ya tiene envío (para no pagar dos etiquetas) o si está marcado para revisar (salvo `force`).
 */
export async function planLabel(db: Database, orderId: string, opts: { force?: boolean } = {}): Promise<LabelPlan> {
  const data = await getOrderDetail(db, orderId);
  if (!data) return { ok: false, error: "Pedido no encontrado." };
  const { order, items } = data;
  if (order.status !== "paid") return { ok: false, error: `El pedido #${order.number} no está pagado (estado: ${order.status}).` };
  if (order.trackingNumber || order.shippedAt) {
    return {
      ok: false,
      error: `El pedido #${order.number} ya tiene envío (${order.carrier} ${order.trackingNumber}). No se genera otra etiqueta.`,
    };
  }
  if (order.needsReview && !opts.force) {
    return {
      ok: false,
      error: `El pedido #${order.number} está marcado para REVISAR (sin stock suficiente o importe distinto). Compruébalo antes de enviarlo.`,
    };
  }
  const config = getEnviaConfig();
  if (!config) {
    return {
      ok: false,
      error: "Envia no está configurado: faltan ENVIA_API_KEY, ENVIA_CARRIER y/o ENVIA_SERVICE en .env.local.",
    };
  }
  return { ok: true, orderId, order, config, input: shipmentInputForOrder(order, items) };
}

/** Coste del envío según Envia, como texto (no cobra nada). */
export async function quoteLabel(plan: Extract<LabelPlan, { ok: true }>): Promise<string> {
  const rates = await rateShipment(plan.config, plan.input);
  const first = rates[0] as Record<string, unknown> | undefined;
  return typeof first?.totalPrice === "number"
    ? `${first.totalPrice} ${first.currency ?? "EUR"}`
    : JSON.stringify(first ?? rates).slice(0, 200);
}

export type ShipResult = {
  carrier: string;
  trackingNumber: string;
  labelUrl: string;
  /** false: la etiqueta está pagada en Envia pero el pedido no se pudo marcar como enviado. */
  marked: boolean;
  /** null: no se intentó avisar al cliente. */
  emailOk: boolean | null;
};

/** Genera la etiqueta (COBRA en Envia), marca el pedido como enviado y, si se pide, avisa al cliente. */
export async function shipWithLabel(
  db: Database,
  plan: Extract<LabelPlan, { ok: true }>,
  opts: { notify: boolean },
): Promise<ShipResult> {
  const label = await generateLabel(plan.config, plan.input);
  const carrier = label.carrier.toUpperCase();
  const shipped = await markShipped(db, plan.orderId, {
    carrier,
    trackingNumber: label.trackingNumber,
    labelUrl: label.labelUrl,
  });
  const result: ShipResult = {
    carrier,
    trackingNumber: label.trackingNumber,
    labelUrl: label.labelUrl,
    marked: Boolean(shipped),
    emailOk: null,
  };
  if (shipped && opts.notify && plan.order.email) {
    result.emailOk = await notifyShipped(db, plan.orderId, carrier, label.trackingNumber);
  }
  return result;
}

// ---------------------------------------------------------------------------------------------
// Recogida (panel de administración)
// ---------------------------------------------------------------------------------------------

export type PickupResult =
  | { ok: true; confirmation: string; date: string; orderNumbers: number[]; fee?: number; saved: boolean }
  | { ok: false; error: string; /** true: Envia puede haberla registrado; los pedidos quedan bloqueados hasta comprobarlo. */ uncertain?: boolean };

/**
 * Pide UNA recogida con todos los paquetes etiquetados que aún no tienen recogida (Envia admite una por transportista y día).
 * Los pedidos se reservan antes de llamar a Envia para que dos clics seguidos no pidan dos recogidas.
 */
export async function requestPickup(
  db: Database,
  opts: { date: string; timeFrom: number; timeTo: number; instructions?: string },
): Promise<PickupResult> {
  const config = getEnviaConfig();
  if (!config) return { ok: false, error: "Envia no está configurado (faltan ENVIA_API_KEY, ENVIA_CARRIER o ENVIA_SERVICE)." };

  // Solo los paquetes de ESTE transportista: una recogida es de un único transportista.
  const candidates = (await listPickupCandidates(db)).filter((c) => c.order.carrier?.toLowerCase() === config.carrier.toLowerCase());
  const claimed = await claimPickup(db, candidates.map((c) => c.order.id));
  if (claimed.length === 0) return { ok: false, error: "No hay paquetes con etiqueta pendientes de recogida." };
  const ids = claimed.map((o) => o.id);
  const byId = new Map(candidates.map((c) => [c.order.id, c]));

  const totalWeightGrams = claimed.reduce((sum, o) => {
    const items = byId.get(o.id)?.items ?? [];
    return sum + parcelWeightGrams(items.reduce((s, i) => s + (getProduct(i.productSlug)?.weightGrams ?? 0) * i.quantity, 0));
  }, 0);

  let scheduled;
  try {
    scheduled = await schedulePickup(config, {
      origin: originAddress(getShippingOrigin()),
      date: opts.date,
      timeFrom: opts.timeFrom,
      timeTo: opts.timeTo,
      totalWeightGrams,
      trackingNumbers: claimed.map((o) => o.trackingNumber ?? "").filter(Boolean),
      instructions: opts.instructions,
    });
  } catch (err) {
    console.error("No se pudo pedir la recogida a Envia", err);
    const uncertain = err instanceof EnviaError && err.code === "UNCERTAIN";
    if (!uncertain) await releasePickup(db, ids);
    return { ok: false, uncertain, error: err instanceof Error ? err.message : "Error desconocido al pedir la recogida." };
  }

  const saved = (await confirmPickup(db, ids, { confirmation: scheduled.confirmation, date: opts.date })) === ids.length;
  if (!saved) console.error("Recogida pedida a Envia pero no guardada en todos los pedidos", { confirmation: scheduled.confirmation, ids });
  return {
    ok: true,
    confirmation: scheduled.confirmation,
    date: opts.date,
    fee: scheduled.fee,
    orderNumbers: claimed.map((o) => o.number).sort((a, b) => a - b),
    saved,
  };
}
