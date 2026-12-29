import { and, count, desc, eq, ilike, inArray, isNotNull, isNull, or, sql } from "drizzle-orm";
import { invoices, orderItems, orders, stock } from "./schema";
import type { Database } from "./orders";

// Consultas del panel de administración.

export type OrderFilter = "to-ship" | "shipped" | "all";

export function parseOrderFilter(value: unknown): OrderFilter {
  return value === "shipped" || value === "all" ? value : "to-ship";
}

/**
 * Lista de pedidos, los más recientes primero.
 * - "to-ship": pagados y sin enviar. - "shipped": ya enviados. - "all": todo, incluidos pendientes y caducados.
 */
export async function listOrders(db: Database, filter: OrderFilter, search?: string) {
  const q = search?.trim().replace(/^#/, "") ?? "";
  const filterWhere =
    filter === "to-ship"
      ? and(eq(orders.status, "paid"), isNull(orders.shippedAt))
      : filter === "shipped"
        ? isNotNull(orders.shippedAt)
        : undefined;
  // Búsqueda: número de pedido exacto, o parte del nombre / email / seguimiento.
  const like = `%${q.replace(/[%_\\]/g, (c) => `\\${c}`)}%`;
  const searchWhere = !q
    ? undefined
    : /^\d{1,9}$/.test(q)
      ? eq(orders.number, Number(q))
      : or(ilike(orders.name, like), ilike(orders.email, like), ilike(orders.trackingNumber, like));
  return db
    .select()
    .from(orders)
    .where(and(filterWhere, searchWhere))
    .orderBy(desc(orders.createdAt))
    .limit(200);
}

/** Igual que listOrders, con los artículos de cada pedido (para el resumen del listado). */
export async function listOrdersWithItems(db: Database, filter: OrderFilter, search?: string) {
  const rows = await listOrders(db, filter, search);
  // Resumen de artículos de cada pedido (una sola consulta).
  const items = rows.length
    ? await db.select().from(orderItems).where(inArray(orderItems.orderId, rows.map((o) => o.id)))
    : [];
  return rows.map((order) => ({ order, items: items.filter((i) => i.orderId === order.id) }));
}

/** Cifras de la cabecera del panel. */
export async function getOrderCounts(db: Database) {
  const [toShip] = await db.select({ n: count() }).from(orders).where(and(eq(orders.status, "paid"), isNull(orders.shippedAt)));
  const [review] = await db
    .select({ n: count() })
    .from(orders)
    .where(and(eq(orders.status, "paid"), isNull(orders.shippedAt), eq(orders.needsReview, true)));
  const [shipped] = await db.select({ n: count() }).from(orders).where(isNotNull(orders.shippedAt));
  const [toPickup] = await db
    .select({ n: count() })
    .from(orders)
    .where(and(eq(orders.status, "paid"), isNotNull(orders.shippedAt), isNotNull(orders.labelUrl), isNull(orders.pickupConfirmation)));
  return { toShip: toShip.n, review: review.n, shipped: shipped.n, toPickup: toPickup.n };
}

export async function getOrderDetail(db: Database, orderId: string) {
  const [order] = await db.select().from(orders).where(eq(orders.id, orderId));
  if (!order) return null;
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
  const [invoice] = await db.select().from(invoices).where(eq(invoices.orderId, orderId));
  return { order, items, invoice: invoice ?? null };
}

/** Stock de todos los productos del catálogo; sin fila cuenta como 0. */
export async function getAllStock(db: Database, slugs: string[]): Promise<Map<string, number>> {
  const rows = await db.select().from(stock);
  const map = new Map<string, number>(slugs.map((s) => [s, 0]));
  for (const r of rows) if (map.has(r.slug)) map.set(r.slug, r.quantity);
  return map;
}

/** Fija las unidades disponibles de un producto (crea la fila si no existía). */
export async function setStock(db: Database, slug: string, quantity: number): Promise<void> {
  await db
    .insert(stock)
    .values({ slug, quantity })
    .onConflictDoUpdate({ target: stock.slug, set: { quantity, updatedAt: new Date() } });
}

/**
 * Marca un pedido PAGADO como enviado con transportista y seguimiento. Si ya estaba enviado,
 * corrige los datos pero conserva la fecha de envío original.
 * Devuelve null si el pedido no existe o no está pagado.
 */
export async function markShipped(
  db: Database,
  orderId: string,
  input: { carrier: string; trackingNumber: string; labelUrl?: string },
) {
  const [row] = await db
    .update(orders)
    .set({
      carrier: input.carrier,
      trackingNumber: input.trackingNumber,
      ...(input.labelUrl ? { labelUrl: input.labelUrl } : {}),
      shippedAt: sql`coalesce(${orders.shippedAt}, now())`,
    })
    .where(and(eq(orders.id, orderId), eq(orders.status, "paid")))
    .returning();
  return row ?? null;
}

/**
 * Suma o resta unidades de stock de forma atómica (sin leer antes: dos personas a la vez no se pisan).
 * Nunca baja de 0. Devuelve las unidades que quedan.
 */
export async function adjustStock(db: Database, slug: string, delta: number): Promise<number> {
  const [row] = await db
    .insert(stock)
    .values({ slug, quantity: Math.max(0, delta) })
    .onConflictDoUpdate({
      target: stock.slug,
      set: { quantity: sql`greatest(0, ${stock.quantity} + ${delta})`, updatedAt: new Date() },
    })
    .returning({ quantity: stock.quantity });
  return row.quantity;
}

/** Marca temporal en trackingNumber mientras se genera una etiqueta (evita pagar dos etiquetas por el mismo pedido). */
export const LABEL_IN_PROGRESS = "GENERANDO";

/**
 * Reserva el pedido para generar su etiqueta: solo uno de dos clics simultáneos lo consigue.
 * Devuelve false si el pedido ya tiene envío o ya hay una etiqueta en curso.
 */
export async function claimLabel(db: Database, orderId: string): Promise<boolean> {
  const rows = await db
    .update(orders)
    .set({ trackingNumber: LABEL_IN_PROGRESS })
    .where(and(eq(orders.id, orderId), eq(orders.status, "paid"), isNull(orders.trackingNumber), isNull(orders.shippedAt)))
    .returning({ id: orders.id });
  return rows.length > 0;
}

/** Devuelve el pedido a "sin envío" si la etiqueta no llegó a generarse. */
export async function releaseLabel(db: Database, orderId: string): Promise<void> {
  await db
    .update(orders)
    .set({ trackingNumber: null })
    .where(and(eq(orders.id, orderId), eq(orders.trackingNumber, LABEL_IN_PROGRESS), isNull(orders.shippedAt)));
}

// ---------------------------------------------------------------------------------------------
// Recogida del transportista
// ---------------------------------------------------------------------------------------------

/** Marca temporal en pickupConfirmation mientras se pide una recogida (evita pedirla dos veces con dos clics). */
export const PICKUP_IN_PROGRESS = "SOLICITANDO";

const hasLabel = and(eq(orders.status, "paid"), isNotNull(orders.shippedAt), isNotNull(orders.labelUrl), isNotNull(orders.trackingNumber));

/** Pedidos con etiqueta de Envia y sin recogida pedida todavía, con sus artículos (para calcular el peso). */
export async function listPickupCandidates(db: Database) {
  const rows = await db
    .select()
    .from(orders)
    .where(and(hasLabel, isNull(orders.pickupConfirmation)))
    .orderBy(orders.createdAt);
  const items = rows.length ? await db.select().from(orderItems).where(inArray(orderItems.orderId, rows.map((o) => o.id))) : [];
  return rows.map((order) => ({ order, items: items.filter((i) => i.orderId === order.id) }));
}

/** Recogidas ya pedidas (las más recientes) y las que se quedaron "en curso" sin confirmar. */
export async function listRequestedPickups(db: Database, sinceDate: string) {
  return db
    .select()
    .from(orders)
    .where(and(isNotNull(orders.pickupConfirmation), or(eq(orders.pickupConfirmation, PICKUP_IN_PROGRESS), sql`${orders.pickupDate} >= ${sinceDate}`)))
    .orderBy(desc(orders.pickupDate), orders.number)
    .limit(100);
}

/** Reserva los pedidos para una recogida: devuelve solo los que consiguió (otro clic simultáneo no los repite). */
export async function claimPickup(db: Database, orderIds: string[]) {
  if (orderIds.length === 0) return [];
  return db
    .update(orders)
    .set({ pickupConfirmation: PICKUP_IN_PROGRESS })
    .where(and(inArray(orders.id, orderIds), hasLabel, isNull(orders.pickupConfirmation)))
    .returning();
}

/** Devuelve los pedidos a "sin recogida" si no llegó a pedirse. */
export async function releasePickup(db: Database, orderIds: string[]): Promise<void> {
  if (orderIds.length === 0) return;
  await db.update(orders).set({ pickupConfirmation: null, pickupDate: null }).where(and(inArray(orders.id, orderIds), eq(orders.pickupConfirmation, PICKUP_IN_PROGRESS)));
}

/** Guarda la confirmación de la recogida en sus pedidos. Devuelve cuántos se actualizaron. */
export async function confirmPickup(db: Database, orderIds: string[], input: { confirmation: string; date: string }): Promise<number> {
  if (orderIds.length === 0) return 0;
  const rows = await db
    .update(orders)
    .set({ pickupConfirmation: input.confirmation, pickupDate: input.date })
    .where(and(inArray(orders.id, orderIds), eq(orders.pickupConfirmation, PICKUP_IN_PROGRESS)))
    .returning({ id: orders.id });
  return rows.length;
}
