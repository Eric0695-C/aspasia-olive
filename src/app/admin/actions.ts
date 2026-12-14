"use server";

import { createHash } from "node:crypto";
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
import { sendEmail } from "@/lib/email";
import { renderShippedEmail } from "@/lib/email-templates";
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

  let emailOk = true;
  const data = await getOrderWithItems(db, orderId);
  if (data?.order.email) {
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
    } catch (err) {
      console.error("No se pudo enviar el email de envío", orderId, err);
      emailOk = false;
    }
  }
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
