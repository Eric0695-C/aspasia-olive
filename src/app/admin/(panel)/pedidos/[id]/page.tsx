import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CopyButton } from "@/components/admin/CopyButton";
import { LabelPanel } from "@/components/admin/LabelPanel";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { Badge, btnSecondary, Card, CardTitle, Flash, Icon, inputClass, PageHeader, type Tone } from "@/components/admin/ui";
import { recentActivity } from "@/lib/admin/auth";
import { formatDateTime, money, orderState, STATUS_LABEL } from "@/lib/admin/format";
import { requireStaff } from "@/lib/admin/session";
import { getDb } from "@/lib/db";
import { getOrderDetail, LABEL_IN_PROGRESS } from "@/lib/db/admin";
import { formatInvoiceNumber } from "@/lib/db/invoices";
import { getEnviaConfig } from "@/lib/envia";
import { formatPickupDay } from "@/lib/pickup";
import { getProduct } from "@/lib/products";
import { markShippedAction } from "../../../actions";

export const metadata: Metadata = { title: "Pedido" };

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ aviso?: string; detalle?: string }>;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const AVISOS: Record<string, { text: string; tone: Tone }> = {
  enviado: { text: "Listo: el pedido está marcado como enviado y el cliente ha recibido el email con el seguimiento.", tone: "ok" },
  "email-fallido": {
    text: "El pedido quedó marcado como enviado, pero NO se pudo enviar el email al cliente. Usa «Corregir datos de envío» para reintentarlo.",
    tone: "warn",
  },
  "datos-invalidos": { text: "Indica el transportista y el número de seguimiento.", tone: "bad" },
  "no-pagado": { text: "Solo se pueden enviar pedidos pagados.", tone: "bad" },
  "ya-tiene-envio": { text: "Este pedido ya tiene un envío (o alguien está generando su etiqueta ahora mismo). No se genera otra para no pagarla dos veces.", tone: "bad" },
  "etiqueta-error": { text: "No se pudo generar la etiqueta. No se ha cobrado nada y el pedido sigue sin enviar.", tone: "bad" },
  "etiqueta-dudosa": {
    text: "No se sabe si Envia llegó a crear la etiqueta. El pedido queda bloqueado para no pagarla dos veces: míralo en el panel de Envia (Envíos). Si existe, apunta su seguimiento abajo en «Lo envié por otro medio».",
    tone: "bad",
  },
  "envia-sin-guardar": {
    text: "La etiqueta SE HA GENERADO en Envia pero no se pudo guardar en el pedido. Búscala en el panel de Envia y apunta su seguimiento abajo en «Lo envié por otro medio».",
    tone: "bad",
  },
};

export default function OrderPage(props: Props) {
  return (
    <Suspense fallback={<p className="text-stone-500">Cargando pedido…</p>}>
      <Order {...props} />
    </Suspense>
  );
}

async function Order({ params, searchParams }: Props) {
  await requireStaff();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const db = getDb();
  const data = await getOrderDetail(db, id);
  if (!data) notFound();
  const { order, items, invoice } = data;
  const { aviso, detalle } = await searchParams;
  const flash = AVISOS[aviso ?? ""];
  const activity = await recentActivity(db, { orderId: id, limit: 15 });
  const enviaReady = getEnviaConfig() !== null;

  const state = orderState(order);
  const inProgress = order.trackingNumber === LABEL_IN_PROGRESS;
  const paid = order.status === "paid";
  const grams = items.reduce((s, i) => s + (getProduct(i.productSlug)?.weightGrams ?? 0) * i.quantity, 0);
  const addressLines = [
    order.name,
    order.shipLine1,
    order.shipLine2,
    [order.shipPostalCode, order.shipCity].filter(Boolean).join(" "),
    order.shipState,
  ].filter((l): l is string => !!l && l.trim() !== "");

  return (
    <>
      <PageHeader
        back={{ href: "/admin", label: "Pedidos" }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            Pedido #{order.number}
            <Badge tone={state.tone}>{state.label}</Badge>
            {order.needsReview && <Badge tone="bad">Revisar</Badge>}
          </span>
        }
        subtitle={`Hecho el ${formatDateTime(order.createdAt)}${order.paidAt ? ` · pagado el ${formatDateTime(order.paidAt)}` : ""}`}
      />

      {flash && (
        <Flash tone={flash.tone}>
          {flash.text}
          {detalle && <span className="mt-1 block opacity-80">Detalle: {detalle}</span>}
        </Flash>
      )}
      {!flash && detalle && <Flash tone="bad">{detalle}</Flash>}
      {order.needsReview && (
        <Flash tone="warn">
          Este pedido está marcado para <b>revisar</b>: no había stock suficiente al cobrarlo o el importe pagado no coincide. Compruébalo antes de enviarlo.
        </Flash>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          {/* ENVÍO: lo importante, arriba */}
          <Card>
            <CardTitle icon="truck">Envío</CardTitle>
            <div className="space-y-5 p-5">
              {!paid ? (
                <p className="text-stone-600">Este pedido no está pagado ({STATUS_LABEL[order.status] ?? order.status}): no se puede enviar.</p>
              ) : inProgress ? (
                <div className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-900">
                  <b>Hay una etiqueta en curso o quedó a medias.</b> Mira en el panel de Envia (Envíos) si existe. Si existe, apunta su seguimiento abajo en «Lo envié por otro medio». Si no, pide al propietario que lo desbloquee.
                </div>
              ) : order.shippedAt ? (
                <>
                  <dl className="grid gap-4 sm:grid-cols-3">
                    <Info label="Transportista" value={order.carrier ?? "—"} />
                    <Info label="Nº de seguimiento" value={order.trackingNumber ?? "—"} mono copy={order.trackingNumber ?? undefined} />
                    <Info label="Enviado el" value={formatDateTime(order.shippedAt)} />
                  </dl>
                  {order.labelUrl && (
                    <p className="text-sm text-stone-600">
                      {order.pickupConfirmation && order.pickupConfirmation !== "SOLICITANDO" ? (
                        <>Recogida pedida para el {formatPickupDay(order.pickupDate ?? "")} (confirmación {order.pickupConfirmation}).</>
                      ) : (
                        <>Recogida: aún no pedida. <Link href="/admin/recogida" className="font-medium text-olive-800 underline">Pedir recogida</Link></>
                      )}
                    </p>
                  )}
                  {order.labelUrl && (
                    <a href={order.labelUrl} target="_blank" rel="noopener noreferrer" className={btnSecondary}>
                      <Icon name="download" className="h-4 w-4" /> Abrir / reimprimir etiqueta
                    </a>
                  )}
                </>
              ) : enviaReady ? (
                <LabelPanel orderId={order.id} needsReview={order.needsReview} />
              ) : (
                <p className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-sm text-amber-950">
                  Las etiquetas automáticas de Envia no están activadas. Genera la etiqueta en el panel de Envia y apunta aquí el seguimiento.
                </p>
              )}

              {paid && !inProgress && (
                <details className="group rounded-xl border border-stone-200" open={!order.shippedAt && !enviaReady}>
                  <summary className="cursor-pointer select-none rounded-xl px-4 py-3 text-sm font-semibold text-stone-700 hover:bg-stone-50">
                    {order.shippedAt ? "Corregir datos de envío" : "Lo envié por otro medio"}
                  </summary>
                  <ManualShipForm orderId={order.id} carrier={order.carrier} tracking={order.trackingNumber} corrected={!!order.shippedAt} />
                </details>
              )}
              {paid && inProgress && (
                <details className="rounded-xl border border-stone-200" open>
                  <summary className="cursor-pointer select-none px-4 py-3 text-sm font-semibold text-stone-700">Lo envié por otro medio</summary>
                  <ManualShipForm orderId={order.id} carrier={null} tracking={null} corrected={false} />
                </details>
              )}
            </div>
          </Card>

          <Card>
            <CardTitle icon="box" aside={grams > 0 ? <span className="text-xs text-stone-500">Peso aprox. {(grams / 1000).toLocaleString("es-ES", { maximumFractionDigits: 1 })} kg</span> : undefined}>
              Qué hay que preparar
            </CardTitle>
            <ul className="divide-y divide-stone-900/8">
              {items.map((i) => (
                <li key={i.id} className="flex items-center gap-4 px-5 py-3.5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-olive-900 text-lg font-bold text-white">{i.quantity}×</span>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-stone-900">{i.name}</p>
                    <p className="text-sm text-stone-500">{money(i.unitPriceCents)} c/u</p>
                  </div>
                  <p className="font-semibold">{money(i.unitPriceCents * i.quantity)}</p>
                </li>
              ))}
            </ul>
            <dl className="space-y-1.5 border-t border-stone-900/10 bg-stone-50/60 px-5 py-4 text-sm">
              <Row label="Productos" value={money(order.subtotalCents)} />
              <Row label="Envío cobrado" value={money(order.shippingCents)} />
              <Row label="Total (IVA incl.)" value={money(order.totalCents)} bold />
            </dl>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardTitle icon="pin" aside={<CopyButton text={addressLines.join("\n")} label="Copiar dirección" />}>
              Entregar a
            </CardTitle>
            <div className="space-y-4 p-5 text-[15px]">
              <address className="not-italic leading-relaxed text-stone-900">
                {addressLines.map((l, i) => (
                  <span key={i} className={`block ${i === 0 ? "font-semibold" : ""}`}>
                    {l}
                  </span>
                ))}
              </address>
              <div className="space-y-1.5 border-t border-stone-900/10 pt-4 text-sm">
                {order.phone && (
                  <a href={`tel:${order.phone}`} className="flex items-center gap-2 text-stone-700 hover:text-olive-800">
                    <Icon name="phone" className="h-4 w-4 text-stone-400" /> {order.phone}
                  </a>
                )}
                {order.email && (
                  <a href={`mailto:${order.email}`} className="flex items-center gap-2 break-all text-stone-700 hover:text-olive-800">
                    <Icon name="mail" className="h-4 w-4 shrink-0 text-stone-400" /> {order.email}
                  </a>
                )}
              </div>
            </div>
          </Card>

          <Card>
            <CardTitle icon="tag">Pago y factura</CardTitle>
            <div className="space-y-3 p-5 text-sm">
              <p className="text-stone-600">
                Ref. del banco: <span className="font-mono text-stone-900">{order.paymentRef ?? "—"}</span>
              </p>
              {invoice ? (
                <>
                  <p className="text-stone-600">
                    Factura <b className="text-stone-900">{formatInvoiceNumber(invoice.series, invoice.number)}</b> · {money(invoice.totalCents)}
                  </p>
                  <a href={`/admin/pedidos/${order.id}/factura`} className={`${btnSecondary} w-full`}>
                    <Icon name="download" className="h-4 w-4" /> Descargar factura (PDF)
                  </a>
                </>
              ) : (
                <p className="text-stone-500">{paid ? "Este pedido no tiene factura." : "Se emite al cobrar el pedido."}</p>
              )}
            </div>
          </Card>

          {activity.length > 0 && (
            <Card>
              <CardTitle>Historial</CardTitle>
              <ul className="space-y-3 p-5 text-sm">
                {activity.map((a) => (
                  <li key={a.id}>
                    <p className="text-stone-900">
                      <b>{a.username}</b> · {a.action}
                    </p>
                    <p className="text-xs text-stone-500">
                      {formatDateTime(a.createdAt)}
                      {a.detail && ` · ${a.detail}`}
                    </p>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}

function Info({ label, value, mono, copy }: { label: string; value: string; mono?: boolean; copy?: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-stone-500">{label}</dt>
      <dd className={`mt-1 flex items-center gap-1 text-stone-900 ${mono ? "font-mono text-sm" : "font-medium"}`}>
        <span className="break-all">{value}</span>
        {copy && <CopyButton text={copy} label="" />}
      </dd>
    </div>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className={`flex justify-between ${bold ? "pt-1 text-base font-semibold text-stone-900" : "text-stone-600"}`}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function ManualShipForm({ orderId, carrier, tracking, corrected }: { orderId: string; carrier: string | null; tracking: string | null; corrected: boolean }) {
  return (
    <form action={markShippedAction} className="space-y-4 border-t border-stone-200 p-4">
      <input type="hidden" name="orderId" value={orderId} />
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-stone-800">Transportista</span>
          <input name="carrier" defaultValue={carrier ?? ""} required maxLength={40} placeholder="Correos, SEUR, GLS…" className={inputClass} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-stone-800">Nº de seguimiento</span>
          <input name="trackingNumber" defaultValue={tracking ?? ""} required maxLength={60} className={inputClass} />
        </label>
      </div>
      <p className="text-xs text-stone-500">{corrected ? "Si cambias el seguimiento, el cliente recibe un email nuevo con el dato correcto." : "Al guardar, el pedido pasa a «Enviado» y el cliente recibe un email con el seguimiento."}</p>
      <SubmitButton>{corrected ? "Guardar y avisar al cliente" : "Marcar como enviado y avisar al cliente"}</SubmitButton>
    </form>
  );
}
