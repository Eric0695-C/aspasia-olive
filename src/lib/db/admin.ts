import { and, desc, eq, isNotNull, isNull, sql } from "drizzle-orm";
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
export async function listOrders(db: Database, filter: OrderFilter) {
  const where =
    filter === "to-ship"
      ? and(eq(orders.status, "paid"), isNull(orders.shippedAt))
      : filter === "shipped"
        ? isNotNull(orders.shippedAt)
        : undefined;
  return db.select().from(orders).where(where).orderBy(desc(orders.createdAt)).limit(200);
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
