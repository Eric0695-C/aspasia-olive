import Link from "next/link";
import { Suspense } from "react";
import { formatDateTime, money, STATUS_LABEL } from "@/lib/admin/format";
import { requireAdmin } from "@/lib/admin/session";
import { getDb } from "@/lib/db";
import { listOrders, parseOrderFilter, type OrderFilter } from "@/lib/db/admin";

const TABS: { key: OrderFilter; label: string }[] = [
  { key: "to-ship", label: "Por enviar" },
  { key: "shipped", label: "Enviados" },
  { key: "all", label: "Todos" },
];

export default function OrdersPage({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  return (
    <Suspense fallback={<p className="text-black/60">Cargando…</p>}>
      <Orders searchParams={searchParams} />
    </Suspense>
  );
}

async function Orders({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  await requireAdmin();
  const filter = parseOrderFilter((await searchParams).f);
  const rows = await listOrders(getDb(), filter);

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Pedidos</h1>

      <div className="flex gap-2">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={t.key === "to-ship" ? "/admin" : `/admin?f=${t.key}`}
            className={`rounded-full border px-4 py-1.5 text-sm ${
              filter === t.key ? "border-olive-700 bg-olive-700 text-white" : "border-black/20 hover:bg-black/5"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {rows.length === 0 ? (
        <p className="rounded-xl border border-black/10 bg-white p-6 text-black/60">
          {filter === "to-ship" ? "No hay pedidos pendientes de enviar." : "No hay pedidos."}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-black/10 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-black/10 text-xs uppercase tracking-wide text-black/50">
              <tr>
                <th className="px-4 py-2">Nº</th>
                <th className="px-4 py-2">Fecha</th>
                <th className="px-4 py-2">Cliente</th>
                <th className="px-4 py-2 text-right">Total</th>
                <th className="px-4 py-2">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {rows.map((o) => (
                <tr key={o.id} className="hover:bg-black/[.02]">
                  <td className="px-4 py-2 font-medium">
                    <Link href={`/admin/pedidos/${o.id}`} className="underline">
                      {o.number}
                    </Link>
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap">{formatDateTime(o.paidAt ?? o.createdAt)}</td>
                  <td className="px-4 py-2">{o.name ?? "—"}</td>
                  <td className="px-4 py-2 text-right whitespace-nowrap">{money(o.totalCents)}</td>
                  <td className="px-4 py-2 whitespace-nowrap">
                    {o.shippedAt ? "Enviado" : (STATUS_LABEL[o.status] ?? o.status)}
                    {o.needsReview && (
                      <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">
                        Revisar
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
