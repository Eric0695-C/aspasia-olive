import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

// Sesión del administrador: una sola contraseña (ADMIN_PASSWORD) y una cookie firmada con HMAC
// (ADMIN_SESSION_SECRET) que caduca. Sin ninguna de las dos variables NADIE puede entrar (falla cerrado).
//
// INTERRUPTOR GENERAL: el panel está DESACTIVADO salvo que ADMIN_PANEL_ENABLED="true". Desactivado, /admin responde 404
// (src/proxy.ts) y además aquí nadie puede iniciar sesión ni ejecutar acciones, aunque existan las otras variables.
// El código del panel se conserva para poder reactivarlo.

const COOKIE = "admin_session";
const MAX_AGE_SECONDS = 60 * 60 * 12; // 12 horas

function secret(): string | null {
  const s = process.env.ADMIN_SESSION_SECRET;
  return s && s.length >= 16 ? s : null;
}

const sign = (value: string, key: string) => createHmac("sha256", key).update(value).digest("hex");

function safeEqual(a: string, b: string): boolean {
  // Se comparan hashes de igual longitud para no filtrar la longitud de la contraseña.
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

/** true solo si el panel está activado a propósito (ADMIN_PANEL_ENABLED="true"). Por defecto, apagado. */
export function adminEnabled(): boolean {
  return process.env.ADMIN_PANEL_ENABLED?.trim().toLowerCase() === "true";
}

/** true si el panel está activado y configurado (hay contraseña y secreto). */
export function adminConfigured(): boolean {
  return adminEnabled() && !!process.env.ADMIN_PASSWORD && !!secret();
}

export function passwordMatches(input: string): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!adminEnabled() || !expected || !secret()) return false;
  return safeEqual(input, expected);
}

/** Valor de la cookie: "<caducidad en segundos>.<firma>". Exportada para poder probarla. */
export function makeToken(key: string, nowMs = Date.now()): string {
  const exp = String(Math.floor(nowMs / 1000) + MAX_AGE_SECONDS);
  return `${exp}.${sign(exp, key)}`;
}

export function tokenIsValid(token: string | undefined, key: string, nowMs = Date.now()): boolean {
  if (!token) return false;
  const [exp, sig, ...rest] = token.split(".");
  if (!exp || !sig || rest.length > 0 || !/^\d+$/.test(exp)) return false;
  if (!safeEqual(sig, sign(exp, key))) return false;
  return Number(exp) > Math.floor(nowMs / 1000);
}

export async function createAdminSession(): Promise<void> {
  const key = secret();
  if (!adminEnabled()) throw new Error("El panel de administración está desactivado (ADMIN_PANEL_ENABLED)");
  if (!key) throw new Error("Falta ADMIN_SESSION_SECRET (mínimo 16 caracteres)");
  (await cookies()).set(COOKIE, makeToken(key), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/admin",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function destroyAdminSession(): Promise<void> {
  (await cookies()).delete({ name: COOKIE, path: "/admin" });
}

export async function isAdmin(): Promise<boolean> {
  const key = secret();
  if (!adminEnabled() || !key) return false;
  return tokenIsValid((await cookies()).get(COOKIE)?.value, key);
}

/** Llamar al principio de CADA página y acción del panel (las acciones son endpoints públicos). */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect("/admin/login");
}
