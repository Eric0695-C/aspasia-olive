import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { formatDateTime, money, STATUS_LABEL } from "@/lib/admin/format";
import { requireAdmin } from "@/lib/admin/session";
import { getDb } from "@/lib/db";
import { getOrderDetail } from "@/lib/db/admin";
import { formatInvoiceNumber } from "@/lib/db/invoices";
import { getEnviaConfig } from "@/lib/envia";
import { createEnviaLabelAction, markShippedAction } from "../../../actions";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ aviso?: string; detalle?: string }>;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const AVISOS: Record<string, { text: string; tone: "ok" | "error" }> = {
  enviado: { text: "Pedido marcado como enviado y email enviado al cliente.", tone: "ok" },
  "email-fallido": {
    text: "Pedido marcado como enviado, pero NO se pudo enviar el email al cliente. Pulsa «Guardar y avisar al cliente» para reintentarlo.",
    tone: "error",
  },
  "datos-invalidos": { text: "Indica el transportista y el número de seguimiento.", tone: "error" },
  "no-pagado": { text: "Solo se pueden enviar pedidos pagados.", tone: "error" },
  "envia-no-configurado": { text: "Envia no está configurado (faltan variables ENVIA_*).", tone: "error" },
  "ya-tiene-envio": {
    text: "Este pedido ya tiene número de seguimiento: no se genera otra etiqueta para no pagarla dos veces.",
    tone: "error",
  },
  "envia-error": { text: "Envia no pudo generar la etiqueta. No se ha cobrado nada ni se ha tocado el pedido.", tone: "error" },
  "envia-sin-guardar": {
    text: "La etiqueta SE HA GENERADO en Envia pero no se pudo guardar en el pedido. Búscala en el panel de Envia y usa «Marcar como enviado» con su seguimiento.",
    tone: "error",
  },
};

export default function OrderPage(props: Props) {
  return (
    <Suspense fallback={<p className="text-black/60">Cargando…</p>}>
      <Order {...props} />
    </Suspense>
  );
}

async function Order({ params, searchParams }: Props) {
  await requireAdmin();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const data = await getOrderDetail(getDb(), id);
  if (!data) notFound();
  const { order, items, invoice } = data;
  const query = await searchParams;
  const aviso = AVISOS[query.aviso ?? ""];
  const enviaReady = getEnviaConfig() !== null;

  const address = [
    order.name,
    order.shipLine1,
    order.shipLine2,
    [order.shipPostalCode, order.shipCity].filter(Boolean).join(" "),
    order.shipState,
    order.shipCountry,
  ].filter((l): l is string => !!l && l.trim() !== "");
  const canShip = order.status === "paid";

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin" className="text-sm text-black/60 hover:underline">
          ← Pedidos
        </Link>
        <h1 className="mt-1 text-2xl font-semibold">
          Pedido nº {order.number}
          {order.needsReview && (
            <span className="ml-3 rounded-full bg-amber-100 px-2.5 py-0.5 align-middle text-sm font-medium text-amber-900">
              Revisar
            </span>
          )}
        </h1>
        <p className="text-sm text-black/60">
          {order.shippedAt ? "Enviado" : (STATUS_LABEL[order.status] ?? order.status)} · creado el{" "}
          {formatDateTime(order.createdAt)}
          {order.paidAt && <> · pagado el {formatDateTime(order.paidAt)}</>}
        </p>
      </div>

      {aviso && (
        <p
          role="status"
          className={`rounded-lg border p-3 text-sm ${
            aviso.tone === "ok" ? "border-green-300 bg-green-50 text-green-900" : "border-red-300 bg-red-50 text-red-900"
          }`}
        >
          {aviso.text}
          {query.aviso === "envia-error" && query.detalle ? ` Detalle: ${query.detalle}` : ""}
        </p>
      )}

      {order.needsReview && (
        <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          Este pedido necesita revisión: no había stock suficiente o el importe cobrado no coincide con el esperado.
          Compruébalo en el portal del TPV del banco antes de enviarlo.
        </p>
      )}

      <section className="grid gap-6 sm:grid-cols-2">
        <div className="space-y-1 rounded-xl border border-black/10 bg-white p-4 text-sm">
          <h2 className="mb-2 font-semibold">Cliente</h2>
          <p>{order.name ?? "—"}</p>
          <p>{order.email ?? "—"}</p>
          <p>{order.phone ?? "—"}</p>
          <p className="text-black/60">Idioma del pedido: {order.locale === "ca" ? "catalán" : "español"}</p>
        </div>
        <div className="space-y-1 rounded-xl border border-black/10 bg-white p-4 text-sm">
          <h2 className="mb-2 font-semibold">Dirección de envío</h2>
          {address.length ? address.map((l, i) => <p key={i}>{l}</p>) : <p>—</p>}
        </div>
      </section>

      <section className="rounded-xl border border-black/10 bg-white p-4 text-sm">
        <h2 className="mb-3 font-semibold">Productos</h2>
        <ul className="divide-y divide-black/5">
          {items.map((i) => (
            <li key={i.id} className="flex justify-between gap-4 py-2">
              <span>
                {i.quantity} × {i.name}
              </span>
              <span>{money(i.unitPriceCents * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-3 space-y-1 border-t border-black/10 pt-3">
          <div className="flex justify-between">
            <dt>Envío</dt>
            <dd>{order.shippingCents === 0 ? "Gratis" : money(order.shippingCents)}</dd>
          </div>
          <div className="flex justify-between font-semibold">
            <dt>Total (IVA incluido)</dt>
            <dd>{money(order.totalCents)}</dd>
          </div>
          {invoice && (
            <div className="flex justify-between text-black/60">
              <dt>Factura</dt>
              <dd>{formatInvoiceNumber(invoice.series, invoice.number)}</dd>
            </div>
          )}
        </dl>
      </section>

      {canShip && enviaReady && !order.trackingNumber && (
        <section className="rounded-xl border border-black/10 bg-white p-4 text-sm">
          <h2 className="mb-1 font-semibold">Etiqueta con Envia</h2>
          <p className="mb-3 text-black/60">
            Genera la etiqueta del transportista, guarda el seguimiento, marca el pedido como enviado y avisa al cliente.
            Se cobra en tu cuenta de Envia.
          </p>
          <form action={createEnviaLabelAction}>
            <input type="hidden" name="orderId" value={order.id} />
            <button
              type="submit"
              className="rounded-full bg-olive-700 px-5 py-2 font-medium text-white transition hover:bg-olive-800"
            >
              Generar etiqueta y avisar al cliente
            </button>
          </form>
        </section>
      )}

      {order.labelUrl && (
        <p className="text-sm">
          <a href={order.labelUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-olive-700 underline">
            Ver / imprimir etiqueta (PDF)
          </a>
        </p>
      )}

      {canShip ? (
        <section className="rounded-xl border border-black/10 bg-white p-4 text-sm">
          <h2 className="mb-3 font-semibold">{order.shippedAt ? "Datos del envío" : "Marcar como enviado"}</h2>
          {order.shippedAt && (
            <p className="mb-3 text-black/60">
              Enviado el {formatDateTime(order.shippedAt)}. Si corriges los datos, el cliente recibirá un nuevo
              email.
            </p>
          )}
          <form action={markShippedAction} className="grid gap-3 sm:grid-cols-[1fr_1.5fr_auto] sm:items-end">
            <input type="hidden" name="orderId" value={order.id} />
            <div>
              <label htmlFor="carrier" className="mb-1 block font-medium">
                Transportista
              </label>
              <input
                id="carrier"
                name="carrier"
                list="carriers"
                required
                maxLength={40}
                defaultValue={order.carrier ?? ""}
                className="w-full rounded-lg border border-black/20 px-3 py-2"
              />
              <datalist id="carriers">
                <option value="Correos" />
                <option value="Correos Express" />
                <option value="SEUR" />
                <option value="GLS" />
                <option value="MRW" />
              </datalist>
            </div>
            <div>
              <label htmlFor="trackingNumber" className="mb-1 block font-medium">
                Nº de seguimiento
              </label>
              <input
                id="trackingNumber"
                name="trackingNumber"
                required
                maxLength={60}
                defaultValue={order.trackingNumber ?? ""}
                className="w-full rounded-lg border border-black/20 px-3 py-2"
              />
            </div>
            <button
              type="submit"
              className="rounded-full bg-olive-700 px-5 py-2 font-medium text-white transition hover:bg-olive-800"
            >
              Guardar y avisar al cliente
            </button>
          </form>
          {!order.email && (
            <p className="mt-3 text-amber-800">Este pedido no tiene email de cliente: no se enviará aviso.</p>
          )}
        </section>
      ) : (
        <p className="text-sm text-black/60">Este pedido no está pagado, así que no se puede enviar.</p>
      )}
    </div>
  );
}
