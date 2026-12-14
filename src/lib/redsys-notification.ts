import { findOrderIdByNumber, markOrderPaid, type Database } from "@/lib/db/orders";
import { sendOrderEmails } from "@/lib/order-emails";
import {
  isAuthorized,
  notifiedAmountCents,
  orderNumberFromRef,
  verifyNotification,
  type RedsysConfig,
} from "@/lib/redsys";
import type { Issuer } from "@/lib/site";

export type NotificationInput = { version: string; merchantParameters: string; signature: string };

/**
 * Procesa una notificación del banco y devuelve el código HTTP con el que responderle.
 * - 400: firma o formato inválidos (no se hace nada).
 * - 200: procesada, o firmada pero sin nada que hacer (pago denegado, pedido desconocido).
 * - 500: el pago se registró pero falló el envío de emails; se puede reintentar sin duplicar nada.
 */
export async function handleNotification(
  db: Database,
  config: RedsysConfig,
  input: NotificationInput,
  issuer?: Issuer,
): Promise<{ status: number; message?: string }> {
  const result = verifyNotification(input, config);
  if (!result.valid) {
    console.warn("Notificación de pago rechazada:", result.reason);
    return { status: 400, message: "Firma inválida" };
  }

  const params = result.params;
  const orderNumber = orderNumberFromRef(params.ds_order);
  if (orderNumber === null) {
    // Firmada pero con una operación que no es nuestra: no tiene sentido reintentar.
    console.error("Notificación con número de operación desconocido:", params.ds_order);
    return { status: 200 };
  }

  // Pago denegado, cancelado o con error: el pedido sigue pendiente (el cliente puede reintentar y se crea otro).
  if (!isAuthorized(params)) {
    console.warn(`Pago no autorizado (pedido ${orderNumber}, respuesta ${params.ds_response})`);
    return { status: 200 };
  }

  const orderId = await findOrderIdByNumber(db, orderNumber);
  if (!orderId) {
    console.error("Pago autorizado de un pedido que no existe:", orderNumber);
    return { status: 200 };
  }

  const paid = await markOrderPaid(db, orderId, {
    amountTotalCents: notifiedAmountCents(params),
    paymentRef: params.ds_authorisationcode || null,
  });
  if (paid.processed && paid.needsReview) {
    console.warn("Pedido a revisar (stock o importe):", orderId);
  }

  // Se intenta también en reintentos (processed === false) por si el envío anterior falló.
  // sendOrderEmails no repite lo ya enviado.
  try {
    await sendOrderEmails(db, orderId, issuer);
  } catch (err) {
    console.error("Fallo al enviar los emails del pedido", orderId, err);
    return { status: 500, message: "Error enviando emails" };
  }
  return { status: 200 };
}
