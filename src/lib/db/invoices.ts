import { eq, sql } from "drizzle-orm";
import { splitVat, VAT_RATE_BPS } from "@/lib/tax";
import type { Issuer } from "@/lib/site";
import type { Database } from "./orders";
import { invoiceCounters, invoices, orders } from "./schema";

export type Invoice = typeof invoices.$inferSelect;

/** Año natural en horario de España (las series de facturas cambian el 1 de enero allí). */
function spainYear(date: Date): string {
  return new Intl.DateTimeFormat("es-ES", { timeZone: "Europe/Madrid", year: "numeric" }).format(date);
}

export function formatInvoiceNumber(series: string, number: number): string {
  return `${series}-${String(number).padStart(6, "0")}`;
}

/**
 * Emite la factura simplificada de un pedido PAGADO, con número correlativo y sin huecos.
 * - Idempotente: si el pedido ya tiene factura, devuelve esa misma.
 * - Atómica: el contador y la factura se guardan en la misma transacción; si algo falla,
 *   el número no se consume. El contador bloquea la fila, así que dos facturas simultáneas
 *   de la misma serie nunca reciben el mismo número.
 */
export async function issueInvoice(
  db: Database,
  orderId: string,
  issuer: Issuer,
  now: Date = new Date(),
): Promise<Invoice> {
  return db.transaction(async (tx) => {
    const [existing] = await tx.select().from(invoices).where(eq(invoices.orderId, orderId));
    if (existing) return existing;

    const [order] = await tx.select().from(orders).where(eq(orders.id, orderId));
    if (!order || order.status !== "paid") {
      throw new Error(`No se puede facturar el pedido ${orderId}: no está pagado`);
    }

    const series = `F${spainYear(now)}`;
    const [counter] = await tx
      .insert(invoiceCounters)
      .values({ series, lastNumber: 1 })
      .onConflictDoUpdate({
        target: invoiceCounters.series,
        set: { lastNumber: sql`${invoiceCounters.lastNumber} + 1` },
      })
      .returning({ n: invoiceCounters.lastNumber });

    // El total incluye el envío (se factura al mismo tipo que la mercancía). Confirmalo con tu asesor.
    const { baseCents, taxCents } = splitVat(order.totalCents, VAT_RATE_BPS);

    const [invoice] = await tx
      .insert(invoices)
      .values({
        orderId,
        series,
        number: counter.n,
        issuedAt: now,
        issuerName: issuer.legalName,
        issuerTaxId: issuer.taxId,
        issuerAddress: issuer.address,
        vatRateBps: VAT_RATE_BPS,
        baseCents,
        taxCents,
        totalCents: order.totalCents,
      })
      .returning();
    return invoice;
  });
}
