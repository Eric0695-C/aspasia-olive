import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { Badge, Card, CardTitle, Field, Flash, inputClass, PageHeader, type Tone } from "@/components/admin/ui";
import { requireStaff } from "@/lib/admin/session";
import { getDb } from "@/lib/db";
import { listPickupCandidates, listRequestedPickups, PICKUP_IN_PROGRESS } from "@/lib/db/admin";
import { getEnviaConfig } from "@/lib/envia";
import { getProduct } from "@/lib/products";
import { formatPickupDay, madridToday, nextPickupDay, PICKUP_WINDOWS } from "@/lib/pickup";
import { parcelWeightGrams } from "@/lib/shipping";
import { releasePickupAction, requestPickupAction } from "../../actions";

export const metadata: Metadata = { title: "Recogida" };

type Props = { searchParams: Promise<{ aviso?: string; detalle?: string }> };

const AVISOS: Record<string, { text: (d?: string) => string; tone: Tone }> = {
  "recogida-ok": { text: (d) => `Recogida pedida. Confirmación del transportista: ${d ?? "—"}.`, tone: "ok" },
  "recogida-sin-guardar": {
    text: (d) => `La recogida SE HA PEDIDO en Envia (confirmación ${d ?? "—"}) pero no se pudo guardar en todos los pedidos. No la pidas otra vez: míralo en el panel de Envia (Recogidas).`,
    tone: "bad",
  },
  "recogida-error": { text: (d) => `No se pudo pedir la recogida. ${d ?? ""} Los paquetes siguen pendientes y puedes volver a intentarlo.`, tone: "bad" },
  "recogida-dudosa": {
    text: (d) => `${d ?? ""} Los paquetes quedan «en curso» para no pedirla dos veces. Comprueba en el panel de Envia (Recogidas) y, si NO existe, pulsa «Ya comprobé: no hay recogida».`,
    tone: "bad",
  },
  "datos-invalidos": { text: (d) => d ?? "Revisa el día y la franja horaria.", tone: "bad" },
};

export default function PickupPage(props: Props) {
  return (
    <Suspense fallback={<p className="text-stone-500">Cargando recogida…</p>}>
      <Pickup {...props} />
    </Suspense>
  );
}

async function Pickup({ searchParams }: Props) {
  await requireStaff();
  const { aviso, detalle } = await searchParams;
  const flash = AVISOS[aviso ?? ""];
  const db = getDb();
  const config = getEnviaConfig();
  const [allCandidates, requested] = await Promise.all([listPickupCandidates(db), listRequestedPickups(db, madridToday())]);
  const candidates = allCandidates.filter((c) => !config || c.order.carrier?.toLowerCase() === config.carrier.toLowerCase());
  const others = allCandidates.length - candidates.length;
  const weightOf = (items: { productSlug: string; quantity: number }[]) =>
    parcelWeightGrams(items.reduce((s, i) => s + (getProduct(i.productSlug)?.weightGrams ?? 0) * i.quantity, 0));
  const totalKg = candidates.reduce((s, c) => s + weightOf(c.items), 0) / 1000;
  const minDay = nextPickupDay();

  const stuck = requested.filter((o) => o.pickupConfirmation === PICKUP_IN_PROGRESS);
  const done = requested.filter((o) => o.pickupConfirmation !== PICKUP_IN_PROGRESS);
  const groups = new Map<string, typeof done>();
  for (const o of done) groups.set(`${o.pickupDate}|${o.pickupConfirmation}`, [...(groups.get(`${o.pickupDate}|${o.pickupConfirmation}`) ?? []), o]);

  return (
    <>
      <PageHeader title="Recogida" subtitle="Pide al transportista que pase a recoger los paquetes que ya tienen etiqueta. Una sola petición sirve para todos los paquetes pendientes." />
      {flash && <Flash tone={flash.tone}>{flash.text(detalle)}</Flash>}
      {!config && <Flash tone="warn">Envia no está configurado en este entorno: no se pueden pedir recogidas desde aquí.</Flash>}

      {stuck.length > 0 && (
        <Card className="mb-6 border-red-300">
          <CardTitle icon="truck">Recogida en curso sin confirmar</CardTitle>
          <div className="space-y-3 p-5 text-sm text-red-900">
            <p>
              Pedidos {stuck.map((o) => `#${o.number}`).join(", ")}: no se sabe si Envia llegó a registrar la recogida. Míralo en el panel de Envia (Recogidas).
            </p>
            <form action={releasePickupAction}>
              <SubmitButton variant="secondary" pendingText="Liberando…" confirm="¿Has comprobado en Envia que NO hay ninguna recogida pedida para estos paquetes?">
                Ya comprobé: no hay recogida
              </SubmitButton>
            </form>
          </div>
        </Card>
      )}

      <Card className="mb-6">
        <CardTitle icon="box" aside={candidates.length > 0 ? <Badge tone="warn">{candidates.length}</Badge> : undefined}>Paquetes esperando recogida</CardTitle>
        {candidates.length === 0 ? (
          <p className="p-5 text-stone-600">No hay paquetes pendientes: todo lo etiquetado ya tiene recogida pedida (o aún no has generado etiquetas).</p>
        ) : (
          <>
            <ul className="divide-y divide-stone-900/8">
              {candidates.map(({ order: o, items }) => (
                <li key={o.id} className="flex items-center gap-4 px-5 py-3">
                  <Link href={`/admin/pedidos/${o.id}`} className="font-display text-lg text-olive-900 hover:underline">#{o.number}</Link>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-stone-900">{o.name ?? "—"}{o.shipCity ? ` · ${o.shipCity}` : ""}</p>
                    <p className="truncate text-xs text-stone-500">{o.carrier} {o.trackingNumber}</p>
                  </div>
                  <span className="shrink-0 text-sm text-stone-600">{(weightOf(items) / 1000).toFixed(1)} kg</span>
                </li>
              ))}
            </ul>
            <form action={requestPickupAction} className="space-y-4 border-t border-stone-900/8 p-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Día de la recogida" hint="De lunes a viernes. Desde el siguiente día laborable.">
                  <input type="date" name="date" required min={minDay} defaultValue={minDay} className={inputClass} />
                </Field>
                <Field label="Franja horaria">
                  <select name="window" defaultValue="9-18" className={inputClass}>
                    {PICKUP_WINDOWS.map((w) => (
                      <option key={w.value} value={w.value}>{w.label}</option>
                    ))}
                  </select>
                </Field>
              </div>
              <Field label="Indicaciones para el conductor (opcional)" hint="Ej.: «Llamar al llegar», «Los paquetes están en la puerta».">
                <input type="text" name="instructions" maxLength={200} className={inputClass} />
              </Field>
              <SubmitButton pendingText="Pidiendo recogida…" confirm={`Se pedirá al transportista la recogida de ${candidates.length} ${candidates.length === 1 ? "paquete" : "paquetes"} (${totalKg.toFixed(1)} kg). Envia puede cobrar una tarifa por la recogida. ¿Continuar?`}>
                Pedir recogida de {candidates.length} {candidates.length === 1 ? "paquete" : "paquetes"}
              </SubmitButton>
              {others > 0 && <p className="text-xs text-stone-500">Hay {others} paquete(s) de otro transportista que no se incluyen aquí.</p>}
            </form>
          </>
        )}
      </Card>

      <Card>
        <CardTitle icon="truck">Recogidas pedidas</CardTitle>
        {groups.size === 0 ? (
          <p className="p-5 text-stone-600">Ninguna recogida próxima.</p>
        ) : (
          <ul className="divide-y divide-stone-900/8">
            {[...groups.entries()].map(([key, rows]) => (
              <li key={key} className="space-y-1 px-5 py-4">
                <p className="font-medium text-stone-900">{formatPickupDay(rows[0].pickupDate ?? "")} <span className="font-normal text-stone-500">· confirmación {rows[0].pickupConfirmation}</span></p>
                <p className="text-sm text-stone-600">
                  {rows.map((o, i) => (
                    <span key={o.id}>
                      {i > 0 && ", "}
                      <Link href={`/admin/pedidos/${o.id}`} className="text-olive-800 underline">#{o.number}</Link>
                    </span>
                  ))}
                </p>
              </li>
            ))}
          </ul>
        )}
        <p className="border-t border-stone-900/8 px-5 py-3 text-xs text-stone-500">
          Para cambiar o cancelar una recogida ya pedida, hazlo en el panel de Envia (Recogidas).
        </p>
      </Card>
    </>
  );
}
