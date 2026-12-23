import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { adminEnabled } from "./enabled";
import { createSession, destroySession, getSessionUser, SESSION_HOURS, type StaffProfile } from "./auth";

// Cookie de sesión del panel. Lleva solo un código aleatorio; la sesión vive en la base de datos (auth.ts) y se puede revocar.
//
// INTERRUPTOR GENERAL: el panel está DESACTIVADO salvo que ADMIN_PANEL_ENABLED="true". Desactivado, /admin responde 404
// (src/proxy.ts) y además aquí nadie puede iniciar sesión ni ejecutar acciones.

const COOKIE = "admin_session";

export async function startSession(userId: string): Promise<void> {
  if (!adminEnabled()) throw new Error("El panel de administración está desactivado (ADMIN_PANEL_ENABLED)");
  const { token } = await createSession(getDb(), userId);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    // "lax" y no "strict": con "strict" un enlace al panel desde un email o un chat llegaría sin sesión.
    // Las acciones del panel están protegidas aparte (Next comprueba el origen de cada Server Action).
    sameSite: "lax",
    path: "/admin",
    maxAge: SESSION_HOURS * 3600,
  });
}

export async function endSession(): Promise<void> {
  const jar = await cookies();
  await destroySession(getDb(), jar.get(COOKIE)?.value);
  jar.delete({ name: COOKIE, path: "/admin" });
}

export async function currentSessionToken(): Promise<string | undefined> {
  return (await cookies()).get(COOKIE)?.value;
}

/** Persona con sesión válida (o null). Una sola consulta por petición aunque se llame varias veces. */
export const getCurrentStaff = cache(async (): Promise<StaffProfile | null> => {
  // Primero la cookie: leerla hace la página dinámica. Si se comprobase antes el interruptor, el resultado "sin sesión"
  // quedaría fijado al compilar (cuando ADMIN_PANEL_ENABLED puede no estar) y nadie podría entrar nunca.
  const token = await currentSessionToken();
  if (!adminEnabled()) return null;
  return getSessionUser(getDb(), token);
});

/**
 * Llamar al principio de CADA página y acción del panel (las acciones son endpoints públicos).
 * Con contraseña temporal solo deja entrar a «Mi cuenta» (allowPasswordChange) hasta que elija una propia.
 */
export async function requireStaff(opts: { allowPasswordChange?: boolean } = {}): Promise<StaffProfile> {
  const user = await getCurrentStaff();
  if (!user) redirect("/admin/login");
  if (user.mustChangePassword && !opts.allowPasswordChange) redirect("/admin/cuenta");
  return user;
}

/** Como requireStaff, pero solo para propietarios (gestión de personas). */
export async function requireOwner(): Promise<StaffProfile> {
  const user = await requireStaff();
  if (user.role !== "owner") redirect("/admin");
  return user;
}
