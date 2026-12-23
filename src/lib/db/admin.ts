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
  return { toShip: toShip.n, review: review.n, shipped: shipped.n };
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
