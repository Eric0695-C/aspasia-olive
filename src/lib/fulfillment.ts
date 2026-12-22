import { createHash } from "node:crypto";
import type { Database } from "@/lib/db/orders";
import { getOrderWithItems } from "@/lib/db/orders";
import { sendEmail } from "@/lib/email";
import { renderShippedEmail } from "@/lib/email-templates";
import { destinationAddress, originAddress, type ShipmentInput } from "@/lib/envia";
import { getProduct } from "@/lib/products";
import { getShippingOrigin } from "@/lib/site";

// Lógica de envío compartida por el panel de administración (src/app/admin) y por el script `npm run pedidos`.

/** Datos del envío de un pedido: origen (la finca), destino, peso total y valor declarado de la mercancía. */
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
  const weightGrams = items.reduce((sum, i) => sum + (getProduct(i.productSlug)?.weightGrams ?? 0) * i.quantity, 0);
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
