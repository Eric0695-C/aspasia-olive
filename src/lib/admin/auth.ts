import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual, type BinaryLike } from "node:crypto";
import { and, desc, eq, gt, lt, ne, sql } from "drizzle-orm";
import type { Database } from "@/lib/db/orders";
import { staffActivity, staffSessions, staffUsers } from "@/lib/db/schema";

// Usuarios, contraseñas y sesiones del panel de administración. Todo recibe la base de datos por parámetro
// (así se prueba con Postgres embebido); la cookie y las redirecciones están en session.ts.

export type StaffUser = typeof staffUsers.$inferSelect;
export type StaffRole = StaffUser["role"];
/** Lo que se puede enseñar a las pantallas: nunca el hash de la contraseña. */
export type StaffProfile = Pick<StaffUser, "id" | "username" | "displayName" | "role" | "mustChangePassword">;

export const ROLE_LABEL: Record<StaffRole, string> = { owner: "Propietario", staff: "Operador" };

export const SESSION_HOURS = 12;
export const MAX_FAILED_ATTEMPTS = 5;
export const LOCK_MINUTES = 15;
export const MIN_PASSWORD_LENGTH = 10;

// ---------------------------------------------------------------------------------------------
// Contraseñas (scrypt con sal propia; formato "scrypt$N$r$p$sal$hash" para poder subir el coste más adelante)
// ---------------------------------------------------------------------------------------------

const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 } as const;

const scryptAsync = (password: BinaryLike, salt: BinaryLike, keylen: number, opts: { N: number; r: number; p: number }) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(password, salt, keylen, opts, (err, key) => (err ? reject(err) : resolve(key))),
  );

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scryptAsync(password.normalize("NFKC"), salt, SCRYPT.keylen, SCRYPT);
  return ["scrypt", SCRYPT.N, SCRYPT.r, SCRYPT.p, salt.toString("base64"), key.toString("base64")].join("$");
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [alg, n, r, p, salt, hash] = stored.split("$");
  if (alg !== "scrypt" || !n || !r || !p || !salt || !hash) return false;
  const expected = Buffer.from(hash, "base64");
  try {
    const key = await scryptAsync(password.normalize("NFKC"), Buffer.from(salt, "base64"), expected.length, {
      N: Number(n),
      r: Number(r),
      p: Number(p),
    });
    return key.length === expected.length && timingSafeEqual(key, expected);
  } catch {
    return false;
  }
}

// Hash de relleno: si el usuario no existe se verifica contra este para tardar lo mismo y no revelar qué usuarios hay.
const dummyHash = hashPassword("relleno-para-igualar-tiempos");

/** Texto de error si la contraseña no es aceptable, o null si vale. */
export function passwordProblem(password: string, username?: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) return `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`;
  if (password.length > 200) return "La contraseña es demasiado larga.";
  if (username && username.length >= 4 && password.toLowerCase().includes(username.toLowerCase())) return "La contraseña no puede contener el nombre de usuario.";
  if (/^(.)\1+$/.test(password)) return "Elige una contraseña menos obvia.";
  return null;
}

// Sin 0/O ni 1/l/I para poder dictarla o leerla sin equivocarse.
const READABLE = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** Contraseña temporal legible, ej. "kT9m-Rw4x-Pq7z" (se muestra una sola vez). */
export function generateTempPassword(): string {
  const group = () => Array.from({ length: 4 }, () => READABLE[randomInt(READABLE.length)]).join("");
  return `${group()}-${group()}-${group()}`;
}

// ---------------------------------------------------------------------------------------------
// Usuarios
// ---------------------------------------------------------------------------------------------

export function normalizeUsername(raw: string): string | null {
  const u = raw.trim().toLowerCase();
  return /^[a-z0-9][a-z0-9._-]{2,31}$/.test(u) ? u : null;
}

const profile = (u: StaffUser): StaffProfile => ({
  id: u.id,
  username: u.username,
  displayName: u.displayName,
  role: u.role,
  mustChangePassword: u.mustChangePassword,
});

export type CreateUserResult =
  | { ok: true; user: StaffProfile; tempPassword: string }
  | { ok: false; error: string };

/** Crea una persona con contraseña temporal: en su primer acceso tendrá que elegir la suya. */
export async function createStaffUser(
  db: Database,
  input: { username: string; displayName: string; role: StaffRole },
): Promise<CreateUserResult> {
  const username = normalizeUsername(input.username);
  if (!username) return { ok: false, error: "El usuario debe tener entre 3 y 32 caracteres: letras, números, punto, guion o guion bajo." };
  const displayName = input.displayName.trim();
  if (displayName.length < 2 || displayName.length > 60) return { ok: false, error: "Escribe el nombre de la persona (2 a 60 caracteres)." };
  const [exists] = await db.select({ id: staffUsers.id }).from(staffUsers).where(eq(staffUsers.username, username));
  if (exists) return { ok: false, error: `Ya existe el usuario «${username}».` };
  const tempPassword = generateTempPassword();
  const [row] = await db
    .insert(staffUsers)
    .values({ username, displayName, role: input.role, passwordHash: await hashPassword(tempPassword), mustChangePassword: true })
    .returning();
  return { ok: true, user: profile(row), tempPassword };
}

export async function listStaffUsers(db: Database) {
  return db.select().from(staffUsers).orderBy(staffUsers.createdAt);
}

export async function findStaffByUsername(db: Database, username: string): Promise<StaffUser | null> {
  const name = normalizeUsername(username);
  if (!name) return null;
  const [row] = await db.select().from(staffUsers).where(eq(staffUsers.username, name));
  return row ?? null;
}

// ---------------------------------------------------------------------------------------------
// Inicio de sesión
// ---------------------------------------------------------------------------------------------

export type AuthResult =
  | { ok: true; user: StaffProfile }
  | { ok: false; reason: "invalid" }
  | { ok: false; reason: "locked"; retryAt: Date };

/**
 * Comprueba usuario y contraseña. Tras MAX_FAILED_ATTEMPTS fallos seguidos la cuenta se bloquea LOCK_MINUTES
 * (con la contraseña correcta tampoco entra mientras dure el bloqueo). El mensaje es el mismo si el usuario no existe.
 */
export async function authenticate(db: Database, username: string, password: string, now = new Date()): Promise<AuthResult> {
  const user = await findStaffByUsername(db, username);
  if (!user || !user.active) {
    await verifyPassword(password, await dummyHash);
    return { ok: false, reason: "invalid" };
  }
  if (user.lockedUntil && user.lockedUntil > now) return { ok: false, reason: "locked", retryAt: user.lockedUntil };

  if (!(await verifyPassword(password, user.passwordHash))) {
    const attempts = user.failedAttempts + 1;
    const lock = attempts >= MAX_FAILED_ATTEMPTS;
    await db
      .update(staffUsers)
      .set({ failedAttempts: lock ? 0 : attempts, lockedUntil: lock ? new Date(now.getTime() + LOCK_MINUTES * 60_000) : null })
      .where(eq(staffUsers.id, user.id));
    return lock
      ? { ok: false, reason: "locked", retryAt: new Date(now.getTime() + LOCK_MINUTES * 60_000) }
      : { ok: false, reason: "invalid" };
  }

  await db.update(staffUsers).set({ failedAttempts: 0, lockedUntil: null, lastLoginAt: now }).where(eq(staffUsers.id, user.id));
  return { ok: true, user: profile(user) };
}

// ---------------------------------------------------------------------------------------------
// Sesiones (la cookie lleva un código aleatorio; en la base de datos solo está su hash)
// ---------------------------------------------------------------------------------------------

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function createSession(db: Database, userId: string, now = new Date()): Promise<{ token: string; expiresAt: Date }> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(now.getTime() + SESSION_HOURS * 3600_000);
  await db.insert(staffSessions).values({ tokenHash: hashToken(token), userId, expiresAt });
  // Limpieza de sesiones caducadas (de cualquiera): mantiene la tabla pequeña sin tareas programadas.
  await db.delete(staffSessions).where(lt(staffSessions.expiresAt, now));
  return { token, expiresAt };
}

/** Persona de una sesión válida (no caducada y con la cuenta activa), o null. */
export async function getSessionUser(db: Database, token: string | undefined, now?: Date): Promise<StaffProfile | null> {
  if (!token || token.length > 100) return null;
  const [row] = await db
    .select({ user: staffUsers })
    .from(staffSessions)
    .innerJoin(staffUsers, eq(staffUsers.id, staffSessions.userId))
    .where(
      and(
        eq(staffSessions.tokenHash, hashToken(token)),
        // Sin `now` se usa la hora de la base de datos (así no se lee el reloj al renderizar la página).
        now ? gt(staffSessions.expiresAt, now) : gt(staffSessions.expiresAt, sql`now()`),
        eq(staffUsers.active, true),
      ),
    );
  return row ? profile(row.user) : null;
}

export async function destroySession(db: Database, token: string | undefined): Promise<void> {
  if (token) await db.delete(staffSessions).where(eq(staffSessions.tokenHash, hashToken(token)));
}

/** Cierra todas las sesiones de una persona, salvo (opcionalmente) la actual. */
export async function destroyUserSessions(db: Database, userId: string, exceptToken?: string): Promise<void> {
  await db
    .delete(staffSessions)
    .where(
      exceptToken
        ? and(eq(staffSessions.userId, userId), ne(staffSessions.tokenHash, hashToken(exceptToken)))
        : eq(staffSessions.userId, userId),
    );
}

// ---------------------------------------------------------------------------------------------
// Cambios de contraseña y de cuenta
// ---------------------------------------------------------------------------------------------

/** La persona cambia su contraseña (comprobando la actual). Cierra sus demás sesiones. */
export async function changeOwnPassword(
  db: Database,
  userId: string,
  current: string,
  next: string,
  keepToken?: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const [user] = await db.select().from(staffUsers).where(eq(staffUsers.id, userId));
  if (!user || !(await verifyPassword(current, user.passwordHash))) return { ok: false, error: "La contraseña actual no es correcta." };
  const problem = passwordProblem(next, user.username);
  if (problem) return { ok: false, error: problem };
  if (await verifyPassword(next, user.passwordHash)) return { ok: false, error: "La nueva contraseña tiene que ser distinta de la actual." };
  await db
    .update(staffUsers)
    .set({ passwordHash: await hashPassword(next), mustChangePassword: false, failedAttempts: 0, lockedUntil: null })
    .where(eq(staffUsers.id, userId));
  await destroyUserSessions(db, userId, keepToken);
  return { ok: true };
}

/** El propietario genera una contraseña temporal nueva (la persona tendrá que cambiarla) y se cierran sus sesiones. */
export async function resetPassword(db: Database, userId: string): Promise<{ ok: true; tempPassword: string } | { ok: false; error: string }> {
  const [user] = await db.select().from(staffUsers).where(eq(staffUsers.id, userId));
  if (!user) return { ok: false, error: "Esa persona no existe." };
  const tempPassword = generateTempPassword();
  await db
    .update(staffUsers)
    .set({ passwordHash: await hashPassword(tempPassword), mustChangePassword: true, failedAttempts: 0, lockedUntil: null })
    .where(eq(staffUsers.id, userId));
  await destroyUserSessions(db, userId);
  return { ok: true, tempPassword };
}

/** Activa o desactiva una cuenta. No deja quedarse sin ningún propietario activo. */
export async function setUserActive(db: Database, userId: string, active: boolean): Promise<{ ok: true } | { ok: false; error: string }> {
  const [user] = await db.select().from(staffUsers).where(eq(staffUsers.id, userId));
  if (!user) return { ok: false, error: "Esa persona no existe." };
  if (!active && user.role === "owner") {
    const owners = await db.select({ id: staffUsers.id }).from(staffUsers).where(and(eq(staffUsers.role, "owner"), eq(staffUsers.active, true)));
    if (owners.length <= 1) return { ok: false, error: "No se puede desactivar al único propietario." };
  }
  await db.update(staffUsers).set({ active }).where(eq(staffUsers.id, userId));
  if (!active) await destroyUserSessions(db, userId);
  return { ok: true };
}

// ---------------------------------------------------------------------------------------------
// Registro de actividad
// ---------------------------------------------------------------------------------------------

export async function logActivity(
  db: Database,
  who: Pick<StaffProfile, "id" | "username">,
  action: string,
  extra: { orderId?: string; detail?: string } = {},
): Promise<void> {
  try {
    await db.insert(staffActivity).values({
      userId: who.id,
      username: who.username,
      action,
      orderId: extra.orderId ?? null,
      detail: extra.detail?.slice(0, 300) ?? null,
    });
  } catch (err) {
    // El registro nunca debe impedir la operación en sí.
    console.error("No se pudo registrar la actividad", action, err);
  }
}

export async function recentActivity(db: Database, opts: { orderId?: string; limit?: number } = {}) {
  return db
    .select()
    .from(staffActivity)
    .where(opts.orderId ? eq(staffActivity.orderId, opts.orderId) : undefined)
    .orderBy(desc(staffActivity.createdAt))
    .limit(opts.limit ?? 30);
}
