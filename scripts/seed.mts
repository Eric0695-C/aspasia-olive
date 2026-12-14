import { getDb } from "@/lib/db";
import { seedStock } from "@/lib/db/seed";

await seedStock(getDb());
console.log("Stock inicial creado (los productos existentes no se modifican).");
process.exit(0);
