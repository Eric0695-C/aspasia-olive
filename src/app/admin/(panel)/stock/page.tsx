import { Suspense } from "react";
import { requireAdmin } from "@/lib/admin/session";
import { getDb } from "@/lib/db";
import { getAllStock } from "@/lib/db/admin";
import { products } from "@/lib/products";
import { setStockAction } from "../../actions";

type Props = { searchParams: Promise<{ guardado?: string; error?: string }> };

const LOW_STOCK = 10;

export default function StockPage(props: Props) {
  return (
    <Suspense fallback={<p className="text-black/60">Cargando…</p>}>
      <Stock {...props} />
    </Suspense>
  );
}

async function Stock({ searchParams }: Props) {
  await requireAdmin();
  const { guardado, error } = await searchParams;
  const stock = await getAllStock(
    getDb(),
    products.map((p) => p.slug),
  );

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Stock</h1>
      <p className="text-sm text-black/60">
        Unidades disponibles ahora. Cada venta pagada las descuenta sola; aquí las corriges cuando entra producto
        nuevo o haces un recuento. Un número negativo significa que se vendió de más.
      </p>

      <ul className="divide-y divide-black/10 rounded-xl border border-black/10 bg-white">
        {products.map((p) => {
          const qty = stock.get(p.slug) ?? 0;
          return (
            <li key={p.slug} className="flex flex-wrap items-center justify-between gap-4 p-4">
              <div>
                <p className="font-medium">
                  {p.name.es} · {p.format}
                </p>
                <p className="text-sm text-black/60">{p.slug}</p>
                {guardado === p.slug && <p className="mt-1 text-sm text-green-800">Guardado.</p>}
                {error === p.slug && (
                  <p className="mt-1 text-sm text-red-700">Introduce un número entero entre 0 y 999999.</p>
                )}
              </div>
              <form action={setStockAction} className="flex items-center gap-3">
                <input type="hidden" name="slug" value={p.slug} />
                <label htmlFor={`q-${p.slug}`} className="sr-only">
                  Unidades de {p.name.es}
                </label>
                <input
                  id={`q-${p.slug}`}
                  name="quantity"
                  type="number"
                  min={0}
                  max={999999}
                  step={1}
                  required
                  defaultValue={qty}
                  className={`w-28 rounded-lg border px-3 py-2 text-right ${
                    qty <= LOW_STOCK ? "border-amber-500 bg-amber-50" : "border-black/20"
                  }`}
                />
                <button
                  type="submit"
                  className="rounded-full bg-olive-700 px-5 py-2 text-sm font-medium text-white transition hover:bg-olive-800"
                >
                  Guardar
                </button>
              </form>
              {qty <= LOW_STOCK && (
                <p className="basis-full text-sm text-amber-800">
                  {qty < 0 ? "Stock negativo: se vendió más de lo que había." : "Queda poco stock."}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
