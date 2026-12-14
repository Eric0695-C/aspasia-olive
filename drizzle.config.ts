import { defineConfig } from "drizzle-kit";

// drizzle-kit no lee .env.local por sí solo.
try {
  process.loadEnvFile(".env.local");
} catch {
  // sin .env.local: se usará DATABASE_URL del entorno, si existe
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/lib/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
