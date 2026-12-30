import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { Badge, Card, Flash, Icon, inputClass, PageHeader } from "@/components/admin/ui";
import { requireStaff } from "@/lib/admin/session";
import { getDb } from "@/lib/db";
import { getAllStock } from "@/lib/db/admin";
import { products } from "@/lib/products";
import { LOW_STOCK_FROM } from "@/lib/stock-label";
import { adjustStockAction, setStockAction } from "../../actions";

export const metadata: Metadata = { title: "Stock" };

type Props = { searchParams: Promise<{ guardado?: string; error?: string }> };

export default function StockPage(props: Props) {
  return (
    <Suspense fallback={<p className="text-stone-500">Cargando stock…</p>}>
      <Stock {...props} />
    </Suspense>
  );
}

async function Stock({ searchParams }: Props) {
  await requireStaff();
  const { guardado, error } = await searchParams;
  const stock = await getAllStock(getDb(), products.map((p) => p.slug));
  const saved = products.find((p) => p.slug === guardado);

  return (
    <>
      <PageHeader title="Stock" subtitle="Lo que cambies aquí se ve al instante en la tienda: cuando llega a 0 el producto aparece como «Agotado»." />
      {saved && <Flash tone="ok">Stock de «{saved.name.es} · {saved.format}» actualizado: ahora hay {stock.get(saved.slug)} {stock.get(saved.slug) === 1 ? "unidad" : "unidades"}.</Flash>}
      {error && <Flash tone="bad">Escribe un número entero de 0 en adelante.</Flash>}

      <div className="grid gap-5 md:grid-cols-2">
        {products.map((p) => {
          const units = stock.get(p.slug) ?? 0;
          const status = units <= 0 ? { label: "Agotado", tone: "bad" as const } : units <= LOW_STOCK_FROM ? { label: "Quedan pocas", tone: "warn" as const } : { label: "En stock", tone: "ok" as const };
          const img = p.thumbnail ?? p.images[0];
          return (
            <Card key={p.slug} className={`scroll-mt-6 overflow-hidden ${guardado === p.slug ? "ring-2 ring-olive-600/40" : ""}`}>
              <div id={p.slug} className="flex items-center gap-4 p-5">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-olive-50">
                  {img ? <Image src={img.src} alt="" width={img.width} height={img.height} className="h-full w-full object-cover" /> : <Icon name="stock" className="h-8 w-8 text-olive-600/50" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 font-semibold leading-snug text-stone-900">{p.name.es}</p>
                  <p className="text-sm text-stone-500">{p.format}</p>
                  <div className="mt-1.5">
                    <Badge tone={status.tone}>{status.label}</Badge>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-4xl font-semibold leading-none text-olive-900">{units}</p>
                  <p className="mt-1 text-xs text-stone-500">{units === 1 ? "unidad" : "unidades"}</p>
                </div>
              </div>

              <div className="space-y-4 border-t border-stone-900/10 bg-stone-50/60 p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="mr-1 text-sm font-medium text-stone-600">Ajustar:</span>
                  {[-10, -1, 1, 10].map((d) => (
                    <form key={d} action={adjustStockAction}>
                      <input type="hidden" name="slug" value={p.slug} />
                      <input type="hidden" name="delta" value={d} />
                      <SubmitButton variant="secondary" pendingText="…" className="min-w-14 px-3 tabular-nums">
                        {d > 0 ? `+${d}` : d}
                      </SubmitButton>
                    </form>
                  ))}
                </div>
                <form action={setStockAction} className="flex items-end gap-2">
                  <input type="hidden" name="slug" value={p.slug} />
                  <label className="flex-1">
                    <span className="mb-1.5 block text-sm font-medium text-stone-600">O fijar la cantidad exacta</span>
                    <input name="quantity" type="number" min={0} max={999999} step={1} inputMode="numeric" required defaultValue={units} className={inputClass} />
                  </label>
                  <SubmitButton>Guardar</SubmitButton>
                </form>
              </div>
            </Card>
          );
        })}
      </div>
      <p className="mt-5 text-sm text-stone-500">Cada venta descuenta el stock sola. Usa este panel solo para altas de producción, recuentos o roturas.</p>
    </>
  );
}
