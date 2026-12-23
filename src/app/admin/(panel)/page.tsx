import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Badge, Card, Icon, inputClass, PageHeader } from "@/components/admin/ui";
import { formatShort, money, orderState } from "@/lib/admin/format";
import { requireStaff } from "@/lib/admin/session";
import { getDb } from "@/lib/db";
import { getOrderCounts, listOrdersWithItems, parseOrderFilter, type OrderFilter } from "@/lib/db/admin";

export const metadata: Metadata = { title: "Pedidos" };

type Props = { searchParams: Promise<{ f?: string; q?: string }> };

export default function OrdersPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<p className="text-stone-500">Cargando pedidos…</p>}>
      <Orders searchParams={searchParams} />
    </Suspense>
  );
}

async function Orders({ searchParams }: Props) {
  const user = await requireStaff();
  const { f, q } = await searchParams;
  const filter = parseOrderFilter(f);
  const search = (q ?? "").trim().slice(0, 60);
  const db = getDb();
  const [rows, counts] = await Promise.all([listOrdersWithItems(db, filter, search), getOrderCounts(db)]);

  const tabs: { key: OrderFilter; label: string; count?: number }[] = [
    { key: "to-ship", label: "Por enviar", count: counts.toShip },
    { key: "shipped", label: "Enviados", count: counts.shipped },
    { key: "all", label: "Todos" },
  ];
  const href = (key: OrderFilter) => `/admin${key === "to-ship" ? "" : `?f=${key}`}`;

  return (
    <>
      <PageHeader title={`Hola, ${user.displayName.split(" ")[0]}`} subtitle={counts.toShip === 0 ? "No hay pedidos esperando envío. Todo al día." : `Hay ${counts.toShip} ${counts.toShip === 1 ? "pedido esperando" : "pedidos esperando"} envío.`} />

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <Stat icon="box" label="Por enviar" value={counts.toShip} tone={counts.toShip > 0 ? "warn" : "ok"} />
        <Stat icon="alert" label="Para revisar" value={counts.review} tone={counts.review > 0 ? "bad" : "ok"} hint="Sin stock suficiente o importe distinto" />
        <Stat icon="truck" label="Enviados" value={counts.shipped} tone="ok" />
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 rounded-xl bg-stone-200/60 p-1" role="tablist">
          {tabs.map((t) => (
            <Link
              key={t.key}
              href={href(t.key)}
              role="tab"
              aria-selected={filter === t.key}
              className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${filter === t.key ? "bg-white text-olive-900 shadow-sm" : "text-stone-600 hover:text-stone-900"}`}
            >
              {t.label}
              {t.count !== undefined && <span className="ml-1.5 text-stone-400">{t.count}</span>}
            </Link>
          ))}
        </div>
        <form action="/admin" className="relative w-full sm:w-72">
          {filter !== "to-ship" && <input type="hidden" name="f" value={filter} />}
          <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input name="q" defaultValue={search} placeholder="Nº de pedido, nombre o email" className={`${inputClass} pl-9`} aria-label="Buscar pedidos" />
        </form>
      </div>

      {rows.length === 0 ? (
        <Card className="px-6 py-14 text-center">
          <Icon name={search ? "search" : "check"} className="mx-auto h-10 w-10 text-olive-600/60" />
          <p className="mt-3 font-medium text-stone-800">{search ? "Ningún pedido coincide con la búsqueda." : filter === "to-ship" ? "No hay pedidos pendientes de enviar." : "No hay pedidos."}</p>
          {search && (
            <Link href={href(filter)} className="mt-2 inline-block text-sm font-medium text-olive-700 underline">
              Quitar la búsqueda
            </Link>
          )}
        </Card>
      ) : (
        <Card className="divide-y divide-stone-900/8 overflow-hidden">
          {rows.map(({ order: o, items }) => {
            const state = orderState(o);
            return (
              <Link key={o.id} href={`/admin/pedidos/${o.id}`} className="group flex items-center gap-4 px-5 py-4 transition hover:bg-olive-50/60">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-lg text-olive-900">#{o.number}</span>
                    <Badge tone={state.tone}>{state.label}</Badge>
                    {o.needsReview && <Badge tone="bad">Revisar</Badge>}
                  </div>
                  <p className="mt-0.5 truncate font-medium text-stone-900">{o.name ?? "—"}</p>
                  <p className="truncate text-sm text-stone-500">
                    {items.map((i) => `${i.quantity}× ${i.name}`).join(" · ")}
                    {o.shipCity && <> · {o.shipCity}</>}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-semibold text-stone-900">{money(o.totalCents)}</p>
                  <p className="text-xs text-stone-500">{formatShort(o.paidAt ?? o.createdAt)}</p>
                </div>
                <Icon name="back" className="hidden h-4 w-4 shrink-0 rotate-180 text-stone-300 transition group-hover:translate-x-0.5 group-hover:text-olive-700 sm:block" />
              </Link>
            );
          })}
        </Card>
      )}
      {rows.length === 200 && <p className="mt-3 text-center text-xs text-stone-500">Se muestran los 200 más recientes. Usa el buscador para encontrar uno concreto.</p>}
    </>
  );
}

function Stat({ icon, label, value, tone, hint }: { icon: "box" | "alert" | "truck"; label: string; value: number; tone: "ok" | "warn" | "bad"; hint?: string }) {
  const color = { ok: "text-emerald-700 bg-emerald-100", warn: "text-amber-800 bg-amber-100", bad: "text-red-800 bg-red-100" }[tone];
  return (
    <Card className="flex items-center gap-4 px-5 py-4">
      <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${color}`}>
        <Icon name={icon} className="h-6 w-6" />
      </span>
      <div>
        <p className="text-2xl font-semibold leading-none text-stone-900">{value}</p>
        <p className="mt-1 text-sm text-stone-600">{label}</p>
        {hint && value > 0 && <p className="text-xs text-red-700">{hint}</p>}
      </div>
    </Card>
  );
}
