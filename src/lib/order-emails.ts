import { sendEmail } from "@/lib/email";
import { renderOrderConfirmation, renderOwnerNotification } from "@/lib/email-templates";
import { getOrderWithItems, markEmailsSent, type Database } from "@/lib/db/orders";
import { formatInvoiceNumber, issueInvoice } from "@/lib/db/invoices";
import { renderInvoicePdf } from "@/lib/invoice-pdf";
import { getIssuer, type Issuer } from "@/lib/site";

/**
 * Emite la factura de un pedido PAGADO y envía la confirmación (con la factura en PDF) al
 * cliente, más el aviso al dueño. Se hace una sola vez por pedido.
 * - Si ya se enviaron (emails_sent_at), no hace nada.
 * - Si algo falla (datos fiscales sin completar, Resend caído...), lanza: la notificación del banco responde
 *   500 y se puede reintentar. La factura es idempotente y las idempotency keys evitan emails duplicados.
 */
export async function sendOrderEmails(
  db: Database,
  orderId: string,
  issuer: Issuer = getIssuer(),
): Promise<void> {
  const data = await getOrderWithItems(db, orderId);
  if (!data || data.order.status !== "paid" || data.order.emailsSentAt) return;

  const { order, items } = data;
  const invoice = await issueInvoice(db, orderId, issuer);
  const invoiceNumber = formatInvoiceNumber(invoice.series, invoice.number);

  if (order.email) {
    const pdf = await renderInvoicePdf(invoice, order, items);
    await sendEmail({
      to: order.email,
      email: renderOrderConfirmation(order, items, invoiceNumber),
      idempotencyKey: `order-confirmation/${order.id}`,
      attachments: [{ filename: `factura-${invoiceNumber}.pdf`, content: pdf }],
    });
  } else {
    console.warn("Pedido pagado sin email de cliente:", order.id);
  }

  const owner = process.env.ORDERS_NOTIFY_EMAIL;
  if (owner) {
    await sendEmail({
      to: owner,
      email: renderOwnerNotification(order, items),
      idempotencyKey: `order-owner/${order.id}`,
    });
  }

  await markEmailsSent(db, order.id);
}
