import { and, eq, inArray, sql } from "drizzle-orm";
import type { PgDatabase } from "drizzle-orm/pg-core";
import { orderItems, orders, stock } from "./schema";
import type * as schema from "./schema";

// Acepta cualquier driver de Drizzle para Postgres (postgres-js en producción, PGlite en las pruebas).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Database = PgDatabase<any, typeof schema>;

export type Customer = {
  name: string;
  email: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
};

export type NewOrderItem = {
  slug: string;
  name: string;
  unitPriceCents: number;
  quantity: number;
};

/** Stock actual por slug. Un producto sin fila cuenta como 0. */
export async function getStock(db: Database, slugs: string[]): Promise<Map<string, number>> {
  if (slugs.length === 0) return new Map();
  const rows = await db.select().from(stock).where(inArray(stock.slug, slugs));
  const map = new Map<string, number>(slugs.map((s) => [s, 0]));
  for (const r of rows) map.set(r.slug, r.quantity);
  return map;
}

/** Crea el pedido en estado "pending" con una copia de nombres y precios. */
export async function createPendingOrder(
  db: Database,
  input: {
    items: NewOrderItem[];
    subtotalCents: number;
    shippingCents: number;
    locale?: string;
    customer?: Customer;
  },
): Promise<{ id: string; number: number }> {
  return db.transaction(async (tx) => {
    const [order] = await tx
      .insert(orders)
      .values({
        locale: input.locale ?? "es",
        name: input.customer?.name ?? null,
        email: input.customer?.email ?? null,
        phone: input.customer?.phone ?? null,
        shipLine1: input.customer?.line1 ?? null,
        shipLine2: input.customer?.line2 || null,
        shipCity: input.customer?.city ?? null,
        shipState: input.customer?.state ?? null,
        shipPostalCode: input.customer?.postalCode ?? null,
        shipCountry: input.customer?.country ?? null,
        subtotalCents: input.subtotalCents,
        shippingCents: input.shippingCents,
        totalCents: input.subtotalCents + input.shippingCents,
      })
      .returning({ id: orders.id, number: orders.number });
    await tx.insert(orderItems).values(
      input.items.map((i) => ({
        orderId: order.id,
        productSlug: i.slug,
        name: i.name,
        unitPriceCents: i.unitPriceCents,
        quantity: i.quantity,
      })),
    );
    return { id: order.id, number: order.number };
  });
}

/** Id del pedido a partir de su número legible (el banco nos devuelve el número de operación). */
export async function findOrderIdByNumber(db: Database, number: number): Promise<string | null> {
  const [row] = await db.select({ id: orders.id }).from(orders).where(eq(orders.number, number));
  return row?.id ?? null;
}

/** No se pudo iniciar el pago: el pedido pendiente ya no sirve. */
export async function failPendingOrder(db: Database, orderId: string) {
  await db
    .update(orders)
    .set({ status: "failed" })
    .where(and(eq(orders.id, orderId), eq(orders.status, "pending")));
}

/** El pedido no se pagó y ya no se va a pagar. */
export async function expireOrder(db: Database, orderId: string) {
  await db
    .update(orders)
    .set({ status: "expired" })
    .where(and(eq(orders.id, orderId), eq(orders.status, "pending")));
}

export async function getOrderWithItems(db: Database, orderId: string) {
  const [order] = await db.select().from(orders).where(eq(orders.id, orderId));
  if (!order) return null;
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
  return { order, items };
}

export async function markEmailsSent(db: Database, orderId: string) {
  await db.update(orders).set({ emailsSentAt: new Date() }).where(eq(orders.id, orderId));
}

export type PaidDetails = {
  /** Importe que el banco dice haber cobrado, en céntimos. */
  amountTotalCents: number | null;
  /** Código de autorización del banco. */
  paymentRef?: string | null;
};

export type MarkPaidResult =
  | { processed: false }
  | { processed: true; orderId: string; needsReview: boolean };

/**
 * Marca el pedido como pagado y descuenta el stock, todo en una transacción.
 * Es IDEMPOTENTE: el banco puede reenviar la misma notificación; solo la primera hace efecto,
 * porque el UPDATE solo afecta a pedidos que siguen en "pending".
 */
export async function markOrderPaid(
  db: Database,
  orderId: string,
  details: PaidDetails,
): Promise<MarkPaidResult> {
  return db.transaction(async (tx) => {
    const [order] = await tx
      .update(orders)
      .set({
        status: "paid",
        paidAt: new Date(),
        paymentRef: details.paymentRef ?? null,
      })
      .where(and(eq(orders.id, orderId), eq(orders.status, "pending")))
      .returning();

    if (!order) return { processed: false };

    let needsReview = details.amountTotalCents !== order.totalCents;

    const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, orderId));
    for (const item of items) {
      const [row] = await tx
        .update(stock)
        .set({ quantity: sql`${stock.quantity} - ${item.quantity}`, updatedAt: new Date() })
        .where(eq(stock.slug, item.productSlug))
        .returning({ quantity: stock.quantity });
      // Sin fila de stock o stock negativo: se vendió de más. El cobro ya se hizo; lo revisa una persona.
      if (!row || row.quantity < 0) needsReview = true;
    }

    if (needsReview) {
      await tx.update(orders).set({ needsReview: true }).where(eq(orders.id, orderId));
    }
    return { processed: true, orderId, needsReview };
  });
}
