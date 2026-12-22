import { getAllStock, getOrderDetail, listOrders, markShipped, setStock, type OrderFilter } from "@/lib/db/admin";
import { formatInvoiceNumber } from "@/lib/db/invoices";
import { findOrderIdByNumber, type Database } from "@/lib/db/orders";
import { getEnviaConfig } from "@/lib/envia";
import { notifyShipped, planLabel, quoteLabel, shipWithLabel } from "@/lib/fulfillment";
import { renderInvoicePdf } from "@/lib/invoice-pdf";
import { formatEUR } from "@/lib/money";
import { products } from "@/lib/products";

// Mini panel LOCAL para gestionar pedidos y stock (`npm run panel`). Sin login: solo escucha en 127.0.0.1 de tu equipo
// (ver scripts/panel.mts). Aun así valida el Host, el Origin y un token en cada formulario, para que ninguna web
// abierta en tu navegador pueda mandarle órdenes. Es una función Request -> Response para poder probarla sin servidor.

export type PanelContext = {
  db: Database;
  /** Token de un solo arranque que acompaña a todos los formularios. */
  csrf: string;
  /** Hosts aceptados, por ejemplo ["127.0.0.1:4000", "localhost:4000"]. */
  hosts: string[];
};

const esc = (v: unknown) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const fecha = (d: Date | null) =>
  d
    ? new Intl.DateTimeFormat("es-ES", { timeZone: "Europe/Madrid", dateStyle: "short", timeStyle: "short" }).format(d)
    : "—";

const emailReady = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

function page(title: string, body: string, flash?: { kind: "ok" | "error"; text: string }): Response {
  const envia = getEnviaConfig();
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · Panel Aspasia</title>
<style>
body{font:15px/1.45 system-ui,sans-serif;max-width:960px;margin:0 auto;padding:16px;color:#1d2410;background:#fafaf5}
nav{display:flex;gap:16px;align-items:center;border-bottom:1px solid #ccd;padding-bottom:8px;margin-bottom:16px}
nav b{margin-right:auto}a{color:#2f4a00}
table{border-collapse:collapse;width:100%}th,td{text-align:left;padding:6px 8px;border-bottom:1px solid #e3e5d6;vertical-align:top}
.flash{padding:8px 12px;border-radius:6px;margin-bottom:16px}.ok{background:#e4f3d0}.error{background:#fbdcdc}
.box{border:1px solid #d6d9c4;background:#fff;border-radius:8px;padding:12px;margin:12px 0}
button,input,select{font:inherit;padding:5px 10px}button{cursor:pointer}
.danger{background:#7a1f1f;color:#fff;border:0;border-radius:4px}.muted{color:#666;font-size:13px}.warn{color:#9a5b00;font-weight:600}
</style></head><body>
<nav><b>Panel Aspasia (local)</b><a href="/">Pendientes</a><a href="/?filtro=enviados">Enviados</a><a href="/?filtro=todos">Todos</a><a href="/stock">Stock</a></nav>
<p class="muted">Envia: ${envia ? `${esc(envia.env)} · ${esc(envia.carrier)}/${esc(envia.service)}` : "no configurado"} · Avisos por email: ${emailReady() ? "activos" : "desactivados (faltan RESEND_API_KEY / EMAIL_FROM)"}</p>
${flash ? `<div class="flash ${flash.kind}">${esc(flash.text)}</div>` : ""}
${body}</body></html>`;
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}

const redirect = (to: string, kind: "ok" | "error", text: string) =>
  new Response(null, { status: 303, headers: { location: `${to}${to.includes("?") ? "&" : "?"}${kind}=${encodeURIComponent(text)}` } });

function flashOf(url: URL) {
  const ok = url.searchParams.get("ok");
  const error = url.searchParams.get("error");
  return ok ? { kind: "ok" as const, text: ok.slice(0, 400) } : error ? { kind: "error" as const, text: error.slice(0, 400) } : undefined;
}

const hidden = (ctx: PanelContext) => `<input type="hidden" name="t" value="${esc(ctx.csrf)}">`;

async function listPage(ctx: PanelContext, url: URL) {
  const filtro = url.searchParams.get("filtro");
  const filter: OrderFilter = filtro === "enviados" ? "shipped" : filtro === "todos" ? "all" : "to-ship";
  const rows = await listOrders(ctx.db, filter);
  const title = filter === "to-ship" ? "Pedidos pagados pendientes de enviar" : filter === "shipped" ? "Pedidos enviados" : "Todos los pedidos";
  const body = `<h2>${title}</h2>${
    rows.length === 0
      ? "<p>No hay pedidos.</p>"
      : `<table><tr><th>Pedido</th><th>Fecha</th><th>Cliente</th><th>Destino</th><th>Total</th><th>Estado</th></tr>${rows
          .map(
            (o) => `<tr><td><a href="/pedido/${o.number}">#${o.number}</a></td><td>${fecha(o.paidAt ?? o.createdAt)}</td><td>${esc(o.name)}</td><td>${esc(o.shipPostalCode)} ${esc(o.shipCity)}</td><td>${formatEUR(o.totalCents)}</td><td>${
              o.status !== "paid" ? esc(o.status) : o.shippedAt ? `enviado · ${esc(o.carrier)} ${esc(o.trackingNumber)}` : "pagado, sin enviar"
            }${o.needsReview ? ' <span class="warn">⚠ REVISAR</span>' : ""}</td></tr>`,
          )
          .join("")}</table>`
  }`;
  return page(title, body, flashOf(url));
}

async function orderPage(ctx: PanelContext, number: number, url: URL) {
  const id = await findOrderIdByNumber(ctx.db, number);
  const data = id ? await getOrderDetail(ctx.db, id) : null;
  if (!data) return page("No encontrado", `<p>No existe el pedido ${esc(number)}.</p>`);
  const { order, items, invoice } = data;
  const n = order.number;
  const envia = getEnviaConfig();

  const details = `<div class="box">
<p><b>Estado:</b> ${esc(order.status)}${order.needsReview ? ' <span class="warn">⚠ REVISAR (stock o importe dudoso)</span>' : ""} · creado ${fecha(order.createdAt)} · pagado ${fecha(order.paidAt)} · ref. banco ${esc(order.paymentRef ?? "—")}</p>
<p><b>Cliente:</b> ${esc(order.name)} · ${esc(order.email)} · ${esc(order.phone)}</p>
<p><b>Entrega:</b> ${esc(order.shipLine1)}${order.shipLine2 ? `, ${esc(order.shipLine2)}` : ""}, ${esc(order.shipPostalCode)} ${esc(order.shipCity)} (${esc(order.shipState)})</p>
<table>${items.map((i) => `<tr><td>${i.quantity} × ${esc(i.name)}</td><td>${formatEUR(i.unitPriceCents)}</td></tr>`).join("")}</table>
<p>Subtotal ${formatEUR(order.subtotalCents)} + envío ${formatEUR(order.shippingCents)} = <b>${formatEUR(order.totalCents)}</b></p>
<p><b>Factura:</b> ${invoice ? `${esc(formatInvoiceNumber(invoice.series, invoice.number))} · <a href="/pedido/${n}/factura.pdf">descargar PDF</a>` : "—"}</p>
<p><b>Envío:</b> ${
    order.shippedAt
      ? `${fecha(order.shippedAt)} · ${esc(order.carrier)} · seguimiento ${esc(order.trackingNumber)}${order.labelUrl ? ` · <a href="${esc(order.labelUrl)}" target="_blank" rel="noreferrer">etiqueta PDF</a>` : ""}`
      : "pendiente"
  }</p></div>`;

  let actions = "";
  if (order.status === "paid") {
    const notifyBox = order.email
      ? `<label><input type="checkbox" name="notify" value="1" ${emailReady() ? "checked" : "disabled"}> Avisar al cliente por email${emailReady() ? "" : " (no disponible: faltan RESEND_API_KEY / EMAIL_FROM)"}</label>`
      : "";
    if (!order.shippedAt) {
      actions += `<div class="box"><h3>Etiqueta con Envia</h3>${
        envia
          ? `<form method="post" action="/pedido/${n}/simular" style="display:inline">${hidden(ctx)}<button>Ver coste del envío (no cobra)</button></form>
<form method="post" action="/pedido/${n}/etiqueta" onsubmit="return confirm('Esto COBRA la etiqueta en Envia (entorno ${esc(envia.env)}). ¿Generarla y marcar el pedido #${n} como enviado?')">${hidden(ctx)}${notifyBox}<p><button class="danger">Generar etiqueta y enviar (cobra)</button></p></form>`
          : `<p class="warn">Envia no está configurado (faltan ENVIA_API_KEY, ENVIA_CARRIER y/o ENVIA_SERVICE en .env.local).</p>`
      }</div>`;
    }
    actions += `<div class="box"><h3>${order.shippedAt ? "Corregir el seguimiento" : "Ya lo envié por otro medio (etiqueta hecha a mano)"}</h3>
<form method="post" action="/pedido/${n}/enviado">${hidden(ctx)}
<p><label>Transportista <input name="carrier" maxlength="40" required value="${esc(order.carrier ?? "")}"></label>
<label>Seguimiento <input name="tracking" maxlength="60" required value="${esc(order.trackingNumber ?? "")}"></label></p>
<p>${notifyBox}</p><button>Marcar como enviado</button></form></div>`;
  }
  return page(`Pedido #${n}`, `<h2>Pedido #${n}</h2>${details}${actions}`, flashOf(url));
}

async function stockPage(ctx: PanelContext, url: URL) {
  const stock = await getAllStock(ctx.db, products.map((p) => p.slug));
  const body = `<h2>Stock</h2><table><tr><th>Producto</th><th>Unidades</th><th></th></tr>${products
    .map(
      (p) => `<tr><td>${esc(p.slug)}</td><td colspan="2"><form method="post" action="/stock">${hidden(ctx)}<input type="hidden" name="slug" value="${esc(p.slug)}">
<input name="quantity" type="number" min="0" max="999999" value="${stock.get(p.slug) ?? 0}" style="width:7em"> <button>Guardar</button></form></td></tr>`,
    )
    .join("")}</table>`;
  return page("Stock", body, flashOf(url));
}

export async function handlePanel(req: Request, ctx: PanelContext): Promise<Response> {
  const url = new URL(req.url);
  // Defensa contra DNS rebinding: solo se atiende con el Host de nuestro propio puerto local.
  if (!ctx.hosts.includes(req.headers.get("host") ?? "")) return new Response("Host no permitido", { status: 403 });

  try {
    const post = req.method === "POST";
    let form: FormData | null = null;
    if (post) {
      const origin = req.headers.get("origin");
      if (origin && !ctx.hosts.some((h) => origin === `http://${h}`)) return new Response("Origen no permitido", { status: 403 });
      form = await req.formData();
      if (form.get("t") !== ctx.csrf) return new Response("Token inválido: recarga la página", { status: 403 });
    } else if (req.method !== "GET") {
      return new Response("Método no permitido", { status: 405 });
    }
    const field = (k: string) => String(form?.get(k) ?? "").trim();

    if (!post && url.pathname === "/") return await listPage(ctx, url);
    if (!post && url.pathname === "/stock") return await stockPage(ctx, url);
    if (post && url.pathname === "/stock") {
      const slug = field("slug");
      const quantity = field("quantity");
      if (!products.some((p) => p.slug === slug) || !/^\d{1,6}$/.test(quantity)) return redirect("/stock", "error", "Producto o cantidad no válidos.");
      await setStock(ctx.db, slug, Number(quantity));
      return redirect("/stock", "ok", `Stock de ${slug}: ${quantity} ud.`);
    }

    const m = /^\/pedido\/(\d{1,9})(?:\/(simular|etiqueta|enviado|factura\.pdf))?$/.exec(url.pathname);
    if (m) {
      const number = Number(m[1]);
      const action = m[2];
      const back = `/pedido/${number}`;
      if (!post && !action) return await orderPage(ctx, number, url);

      const id = await findOrderIdByNumber(ctx.db, number);
      if (!id) return redirect("/", "error", `No existe el pedido ${number}.`);

      if (!post && action === "factura.pdf") {
        const data = await getOrderDetail(ctx.db, id);
        if (!data?.invoice) return redirect(back, "error", "Este pedido no tiene factura.");
        const pdf = await renderInvoicePdf(data.invoice, data.order, data.items);
        const name = `factura-${formatInvoiceNumber(data.invoice.series, data.invoice.number)}.pdf`;
        return new Response(Buffer.from(pdf), {
          headers: { "content-type": "application/pdf", "content-disposition": `attachment; filename="${name}"` },
        });
      }

      if (post && action === "simular") {
        const plan = await planLabel(ctx.db, id);
        if (!plan.ok) return redirect(back, "error", plan.error);
        try {
          return redirect(back, "ok", `Coste del envío según Envia: ${await quoteLabel(plan)} (no se ha cobrado nada).`);
        } catch (err) {
          return redirect(back, "error", err instanceof Error ? err.message : "Error al pedir el presupuesto a Envia.");
        }
      }

      if (post && action === "etiqueta") {
        const plan = await planLabel(ctx.db, id);
        if (!plan.ok) return redirect(back, "error", plan.error);
        const notify = form?.get("notify") === "1" && emailReady();
        try {
          const r = await shipWithLabel(ctx.db, plan, { notify });
          if (!r.marked) {
            return redirect(back, "error", `La etiqueta está PAGADA en Envia (${r.carrier} ${r.trackingNumber}) pero el pedido no se marcó como enviado. Anota el seguimiento y márcalo a mano. Etiqueta: ${r.labelUrl}`);
          }
          const mail = r.emailOk === null ? "" : r.emailOk ? " Cliente avisado por email." : " ⚠ El email al cliente falló: avísale a mano.";
          return redirect(back, r.emailOk === false ? "error" : "ok", `Etiqueta generada: ${r.carrier} ${r.trackingNumber}. Pedido marcado como enviado.${mail}`);
        } catch (err) {
          return redirect(back, "error", err instanceof Error ? err.message : "Error al generar la etiqueta con Envia.");
        }
      }

      if (post && action === "enviado") {
        const carrier = field("carrier");
        const tracking = field("tracking");
        if (!carrier || carrier.length > 40 || !tracking || tracking.length > 60) return redirect(back, "error", "Transportista o seguimiento no válidos.");
        const shipped = await markShipped(ctx.db, id, { carrier, trackingNumber: tracking });
        if (!shipped) return redirect(back, "error", "El pedido no está pagado: no se puede marcar como enviado.");
        let mail = "";
        if (form?.get("notify") === "1" && emailReady() && shipped.email) {
          mail = (await notifyShipped(ctx.db, id, carrier, tracking)) ? " Cliente avisado por email." : " ⚠ El email al cliente falló: avísale a mano.";
        }
        return redirect(back, "ok", `Marcado como enviado (${carrier} ${tracking}).${mail}`);
      }
    }
    return new Response("No encontrado", { status: 404 });
  } catch (err) {
    console.error("Error en el panel", err);
    return page("Error", `<p>Algo falló: ${esc(err instanceof Error ? err.message : err)}</p>`);
  }
}
