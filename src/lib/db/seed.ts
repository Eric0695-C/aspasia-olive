import { products } from "@/lib/products";
import type { Database } from "./orders";
import { stock } from "./schema";

/** Crea las filas de stock que falten. NO pisa el stock de productos que ya existen. */
export async function seedStock(db: Database) {
  await db
    .insert(stock)
    .values(products.map((p) => ({ slug: p.slug, quantity: p.initialStock })))
    .onConflictDoNothing();
}
