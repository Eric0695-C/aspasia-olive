import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

let db: ReturnType<typeof drizzle<typeof schema>> | null = null;

/** Conexión a PostgreSQL (solo servidor). Requiere DATABASE_URL. */
export function getDb() {
  if (db) return db;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Falta DATABASE_URL en .env.local");
  // max: 1 y prepare: false -> compatible con funciones serverless y con pools tipo pgbouncer (Neon, Supabase).
  const client = postgres(url, { max: 1, prepare: false });
  db = drizzle(client, { schema });
  return db;
}
