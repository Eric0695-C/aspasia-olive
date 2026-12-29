"use server";

import { redirect } from "next/navigation";
import {
  authenticate,
  changeOwnPassword,
  createStaffUser,
  logActivity,
  resetPassword,
  setUserActive,
  type StaffRole,
} from "@/lib/admin/auth";
import { adminEnabled } from "@/lib/admin/enabled";
import { currentSessionToken, endSession, requireOwner, requireStaff, startSession } from "@/lib/admin/session";
import { getDb } from "@/lib/db";
import { adjustStock, claimLabel, listRequestedPickups, markShipped, releaseLabel, releasePickup, setStock } from "@/lib/db/admin";
import { EnviaError } from "@/lib/envia";
import { notifyShipped, planLabel, quoteLabel, requestPickup, shipWithLabel } from "@/lib/fulfillment";
import { madridToday, parsePickupWindow, pickupDateError } from "@/lib/pickup";
import { getProduct } from "@/lib/products";

// Las Server Actions son endpoints públicos: cada una (salvo el login) comprueba la sesión por su cuenta.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const text = (fd: FormData, key: string) => String(fd.get(key) ?? "");

// ---------------------------------------------------------------------------------------------
// Acceso
// ---------------------------------------------------------------------------------------------

export type LoginState = { error?: string } | undefined;

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  if (!adminEnabled()) return { error: "El panel no está activado." };
  const result = await authenticate(getDb(), text(formData, "username"), text(formData, "password"));
  if (!result.ok) {
    // Retraso fijo para frenar la fuerza bruta.
    await new Promise((resolve) => setTimeout(resolve, 800));
    if (result.reason === "locked") {
      const minutes = Math.max(1, Math.ceil((result.retryAt.getTime() - Date.now()) / 60_000));
      return { error: `Demasiados intentos fallidos. Vuelve a probar en ${minutes} min o pide al propietario que te genere una contraseña nueva.` };
    }
    return { error: "Usuario o contraseña incorrectos." };
  }
  await startSession(result.user.id);
  redirect(result.user.mustChangePassword ? "/admin/cuenta" : "/admin");
}

export async function logoutAction(): Promise<void> {
  await endSession();
  redirect("/admin/login");
}

export type FormState = { ok?: string; error?: string } | undefined;

export async function changePasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireStaff({ allowPasswordChange: true });
  const next = text(formData, "next");
  if (next !== text(formData, "repeat")) return { error: "Las dos contraseñas nuevas no coinciden." };
  const result = await changeOwnPassword(getDb(), user.id, text(formData, "current"), next, await currentSessionToken());
  if (!result.ok) return { error: result.error };
  await logActivity(getDb(), user, "Cambió su contraseña");
  if (user.mustChangePassword) redirect("/admin");
  return { ok: "Contraseña cambiada. Se cerraron las demás sesiones abiertas con tu usuario." };
}

// ---------------------------------------------------------------------------------------------
// Stock
// ---------------------------------------------------------------------------------------------

export async function adjustStockAction(formData: FormData): Promise<void> {
  const user = await requireStaff();
  const slug = text(formData, "slug");
  const delta = Number(text(formData, "delta"));
  if (!getProduct(slug) || !Number.isInteger(delta) || Math.abs(delta) > 1000 || delta === 0) redirect("/admin/stock");
  const left = await adjustStock(getDb(), slug, delta);
  await logActivity(getDb(), user, `Stock ${delta > 0 ? "+" : ""}${delta}`, { detail: `${slug}: ahora ${left}` });
  redirect(`/admin/stock?guardado=${encodeURIComponent(slug)}#${slug}`);
}

export async function setStockAction(formData: FormData): Promise<void> {
  const user = await requireStaff();
  const slug = text(formData, "slug");
  const raw = text(formData, "quantity").trim();
  if (!getProduct(slug)) redirect("/admin/stock");
  if (!/^\d{1,6}$/.test(raw)) redirect(`/admin/stock?error=${encodeURIComponent(slug)}#${slug}`);
  await setStock(getDb(), slug, Number(raw));
  await logActivity(getDb(), user, "Stock fijado", { detail: `${slug}: ${raw}` });
  redirect(`/admin/stock?guardado=${encodeURIComponent(slug)}#${slug}`);
}

// ---------------------------------------------------------------------------------------------
// Envíos
// ---------------------------------------------------------------------------------------------

export type QuoteState = { price?: string; error?: string } | undefined;

/** Pide a Envia el coste de la etiqueta (no cobra nada) para enseñarlo antes de confirmar. */
export async function quoteLabelAction(_prev: QuoteState, formData: FormData): Promise<QuoteState> {
  await requireStaff();
  const orderId = text(formData, "orderId");
  if (!UUID.test(orderId)) return { error: "Pedido no válido." };
  const plan = await planLabel(getDb(), orderId, { force: text(formData, "force") === "1" });
  if (!plan.ok) return { error: plan.error };
  try {
    return { price: await quoteLabel(plan) };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "No se pudo consultar el precio." };
  }
}

/**
 * Genera la etiqueta con Envia (esto COBRA el envío en la cuenta de Envia), guarda el seguimiento, marca el pedido
 * como enviado y avisa al cliente. Se niega si el pedido ya tiene seguimiento o hay otra etiqueta en curso.
 */
export async function createLabelAction(formData: FormData): Promise<void> {
  const user = await requireStaff();
  const orderId = text(formData, "orderId");
  if (!UUID.test(orderId)) redirect("/admin");
  const page = `/admin/pedidos/${orderId}`;
  const db = getDb();

  const plan = await planLabel(db, orderId, { force: text(formData, "force") === "1" });
  if (!plan.ok) redirect(`${page}?aviso=etiqueta-error&detalle=${encodeURIComponent(plan.error.slice(0, 250))}`);
  if (!(await claimLabel(db, orderId))) redirect(`${page}?aviso=ya-tiene-envio`);

  let result;
  try {
    result = await shipWithLabel(db, plan, { notify: true });
  } catch (err) {
    console.error("No se pudo generar la etiqueta con Envia", orderId, err);
    const uncertain = err instanceof EnviaError && err.code === "UNCERTAIN";
    // Si Envia pudo haberla creado, el pedido se queda bloqueado ("GENERANDO") para que nadie genere una segunda a ciegas.
    if (!uncertain) await releaseLabel(db, orderId);
    const detail = err instanceof Error ? err.message : "error desconocido";
    redirect(`${page}?aviso=${uncertain ? "etiqueta-dudosa" : "etiqueta-error"}&detalle=${encodeURIComponent(detail.slice(0, 250))}`);
  }

  if (!result.marked) {
    console.error("Etiqueta de Envia generada pero el pedido no se pudo marcar como enviado", { orderId, tracking: result.trackingNumber, label: result.labelUrl });
    redirect(`${page}?aviso=envia-sin-guardar`);
  }
  await logActivity(db, user, "Generó etiqueta", { orderId, detail: `${result.carrier} ${result.trackingNumber}` });
  redirect(`${page}?aviso=${result.emailOk === false ? "email-fallido" : "enviado"}`);
}

/** Envío hecho por otro medio (o corregir el seguimiento de uno ya hecho): se apunta y se avisa al cliente. */
export async function markShippedAction(formData: FormData): Promise<void> {
  const user = await requireStaff();
  const orderId = text(formData, "orderId");
  if (!UUID.test(orderId)) redirect("/admin");
  const carrier = text(formData, "carrier").trim();
  const trackingNumber = text(formData, "trackingNumber").trim();
  const page = `/admin/pedidos/${orderId}`;
  if (!carrier || carrier.length > 40 || !trackingNumber || trackingNumber.length > 60) redirect(`${page}?aviso=datos-invalidos`);

  const db = getDb();
  const shipped = await markShipped(db, orderId, { carrier, trackingNumber });
  if (!shipped) redirect(`${page}?aviso=no-pagado`);
  await logActivity(db, user, "Marcó como enviado", { orderId, detail: `${carrier} ${trackingNumber}` });
  const emailOk = await notifyShipped(db, orderId, carrier, trackingNumber);
  redirect(`${page}?aviso=${emailOk ? "enviado" : "email-fallido"}`);
}

/**
 * Pide al transportista (vía Envia) que recoja todos los paquetes ya etiquetados. Puede tener coste en Envia.
 * Una sola recogida por día y transportista: si ya hay una ese día, Envia lo rechaza.
 */
export async function requestPickupAction(formData: FormData): Promise<void> {
  const user = await requireStaff();
  const date = text(formData, "date");
  const window = parsePickupWindow(text(formData, "window"));
  const dateError = pickupDateError(date);
  if (dateError || !window) redirect(`/admin/recogida?aviso=datos-invalidos&detalle=${encodeURIComponent(dateError ?? "Elige una franja horaria.")}`);

  const result = await requestPickup(getDb(), {
    date,
    timeFrom: window.from,
    timeTo: window.to,
    instructions: text(formData, "instructions").trim(),
  });
  if (!result.ok) {
    redirect(`/admin/recogida?aviso=${result.uncertain ? "recogida-dudosa" : "recogida-error"}&detalle=${encodeURIComponent(result.error.slice(0, 300))}`);
  }
  await logActivity(getDb(), user, "Pidió recogida", {
    detail: `${date} ${window.value} h · confirmación ${result.confirmation} · pedidos ${result.orderNumbers.map((n) => "#" + n).join(", ")}`,
  });
  redirect(`/admin/recogida?aviso=${result.saved ? "recogida-ok" : "recogida-sin-guardar"}&detalle=${encodeURIComponent(result.confirmation)}`);
}

/** Libera los pedidos que se quedaron "en curso" tras una respuesta dudosa de Envia, una vez comprobado en su panel que NO hay recogida. */
export async function releasePickupAction(formData: FormData): Promise<void> {
  const user = await requireStaff();
  const db = getDb();
  const stuck = (await listRequestedPickups(db, madridToday())).filter((o) => o.pickupConfirmation === "SOLICITANDO");
  await releasePickup(db, stuck.map((o) => o.id));
  if (stuck.length > 0) await logActivity(db, user, "Liberó recogida en curso", { detail: stuck.map((o) => "#" + o.number).join(", ") });
  void formData;
  redirect("/admin/recogida");
}

// ---------------------------------------------------------------------------------------------
// Personas (solo propietarios)
// ---------------------------------------------------------------------------------------------

export type CredentialsState = { error?: string; created?: { username: string; displayName: string; password: string } } | undefined;

export async function createUserAction(_prev: CredentialsState, formData: FormData): Promise<CredentialsState> {
  const owner = await requireOwner();
  const role: StaffRole = text(formData, "role") === "owner" ? "owner" : "staff";
  const result = await createStaffUser(getDb(), { username: text(formData, "username"), displayName: text(formData, "displayName"), role });
  if (!result.ok) return { error: result.error };
  await logActivity(getDb(), owner, "Creó una persona", { detail: `${result.user.username} (${role === "owner" ? "propietario" : "operador"})` });
  return { created: { username: result.user.username, displayName: result.user.displayName, password: result.tempPassword } };
}

export async function resetPasswordAction(_prev: CredentialsState, formData: FormData): Promise<CredentialsState> {
  const owner = await requireOwner();
  const id = text(formData, "userId");
  if (!UUID.test(id)) return { error: "Persona no válida." };
  const result = await resetPassword(getDb(), id);
  if (!result.ok) return { error: result.error };
  await logActivity(getDb(), owner, "Restableció una contraseña", { detail: text(formData, "username") });
  return { created: { username: text(formData, "username"), displayName: text(formData, "displayName"), password: result.tempPassword } };
}

export async function toggleActiveAction(formData: FormData): Promise<void> {
  const owner = await requireOwner();
  const id = text(formData, "userId");
  const active = text(formData, "active") === "1";
  if (!UUID.test(id)) redirect("/admin/personas");
  if (id === owner.id && !active) redirect("/admin/personas?aviso=no-a-ti-mismo");
  const result = await setUserActive(getDb(), id, active);
  if (!result.ok) redirect(`/admin/personas?aviso=${encodeURIComponent(result.error)}`);
  await logActivity(getDb(), owner, active ? "Activó una cuenta" : "Desactivó una cuenta", { detail: text(formData, "username") });
  redirect("/admin/personas");
}
