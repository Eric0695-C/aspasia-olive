"use server";

import { redirect } from "next/navigation";
import {
  adminConfigured,
  createAdminSession,
  destroyAdminSession,
  passwordMatches,
  requireAdmin,
} from "@/lib/admin/session";
import { getDb } from "@/lib/db";
import { markShipped, setStock } from "@/lib/db/admin";
import { getOrderWithItems } from "@/lib/db/orders";
import { EnviaError, generateLabel, getEnviaConfig } from "@/lib/envia";
import { notifyShipped, shipmentInputForOrder } from "@/lib/fulfillment";
import { getProduct } from "@/lib/products";

// Las Server Actions son endpoints públicos: cada una (salvo el login) comprueba la sesión por su cuenta.

export type LoginState = { error?: string } | undefined;

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  if (!adminConfigured()) {
    return { error: "El panel no está configurado: faltan ADMIN_PASSWORD y ADMIN_SESSION_SECRET en el entorno." };
  }
  const password = String(formData.get("password") ?? "");
  if (!passwordMatches(password)) {
    // Retraso fijo para frenar la fuerza bruta.
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return { error: "Contraseña incorrecta." };
  }
  await createAdminSession();
  redirect("/admin");
}

export async function logout(): Promise<void> {
  await destroyAdminSession();
  redirect("/admin/login");
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function markShippedAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const orderId = String(formData.get("orderId") ?? "");
  if (!UUID.test(orderId)) redirect("/admin");
  const carrier = String(formData.get("carrier") ?? "").trim();
  const trackingNumber = String(formData.get("trackingNumber") ?? "").trim();
  const page = `/admin/pedidos/${orderId}`;
  if (!carrier || carrier.length > 40 || !trackingNumber || trackingNumber.length > 60) {
    redirect(`${page}?aviso=datos-invalidos`);
  }

  const db = getDb();
  const shipped = await markShipped(db, orderId, { carrier, trackingNumber });
  if (!shipped) redirect(`${page}?aviso=no-pagado`);

  const emailOk = await notifyShipped(db, orderId, carrier, trackingNumber);
  redirect(`${page}?aviso=${emailOk ? "enviado" : "email-fallido"}`);
}

export async function setStockAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const slug = String(formData.get("slug") ?? "");
  const raw = String(formData.get("quantity") ?? "").trim();
  if (!getProduct(slug)) redirect("/admin/stock");
  if (!/^\d{1,6}$/.test(raw)) redirect(`/admin/stock?error=${encodeURIComponent(slug)}`);

  await setStock(getDb(), slug, Number(raw));
  redirect(`/admin/stock?guardado=${encodeURIComponent(slug)}`);
}

/**
 * Genera la etiqueta con Envia (esto COBRA el envío en la cuenta de Envia), guarda el seguimiento, marca el pedido como
 * enviado y avisa al cliente. Si el pedido ya tiene seguimiento se niega, para no pagar dos etiquetas por el mismo pedido.
 */
export async function createEnviaLabelAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const orderId = String(formData.get("orderId") ?? "");
  if (!UUID.test(orderId)) redirect("/admin");
  const page = `/admin/pedidos/${orderId}`;

  const config = getEnviaConfig();
  if (!config) redirect(`${page}?aviso=envia-no-configurado`);

  const db = getDb();
  const data = await getOrderWithItems(db, orderId);
  if (!data || data.order.status !== "paid") redirect(`${page}?aviso=no-pagado`);
  const { order, items } = data;
  if (order.trackingNumber) redirect(`${page}?aviso=ya-tiene-envio`);

  let label;
  try {
    label = await generateLabel(config, shipmentInputForOrder(order, items));
  } catch (err) {
    console.error("No se pudo generar la etiqueta con Envia", orderId, err);
    const detail = err instanceof EnviaError || err instanceof Error ? err.message : "error desconocido";
    redirect(`${page}?aviso=envia-error&detalle=${encodeURIComponent(detail.slice(0, 200))}`);
  }

  const carrier = label.carrier.toUpperCase();
  const shipped = await markShipped(db, orderId, {
    carrier,
    trackingNumber: label.trackingNumber,
    labelUrl: label.labelUrl,
  });
  if (!shipped) {
    // La etiqueta ya está pagada en Envia: se deja constancia para recuperarla a mano.
    console.error("Etiqueta de Envia generada pero el pedido no se pudo marcar como enviado", {
      orderId,
      tracking: label.trackingNumber,
      label: label.labelUrl,
    });
    redirect(`${page}?aviso=envia-sin-guardar`);
  }

  const emailOk = await notifyShipped(db, orderId, carrier, label.trackingNumber);
  redirect(`${page}?aviso=${emailOk ? "enviado" : "email-fallido"}`);
}
