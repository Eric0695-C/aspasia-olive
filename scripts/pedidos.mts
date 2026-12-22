// Gestión de pedidos y stock desde la línea de comandos (el panel /admin está desactivado).
// Trabaja contra la base de datos de DATABASE_URL (.env.local): si apunta a producción, son pedidos reales.
//
//   npm run pedidos                                  pedidos pagados pendientes de enviar
//   npm run pedidos -- enviados                      pedidos ya enviados (últimos)
//   npm run pedidos -- todos                         todos, incluidos pendientes de pago y caducados
//   npm run pedidos -- ver 1002                      detalle de un pedido
//   npm run pedidos -- etiqueta 1002                 simula: muestra el precio del envío con Envia, NO genera nada
//   npm run pedidos -- etiqueta 1002 --confirmar     genera la etiqueta (COBRA en Envia), marca enviado y avisa al cliente
//   npm run pedidos -- enviado 1002 "Correos Express" 0123456789   marca como enviado una etiqueta hecha a mano en Envia
//   npm run pedidos -- factura 1002                  guarda la factura en PDF en la carpeta facturas/
//   npm run pedidos -- stock                         unidades disponibles
//   npm run pedidos -- stock aove-picual-500ml 80    fija el stock de un producto
//
// Opciones: --confirmar (necesaria para gastar dinero en Envia), --sin-email (no avisar al cliente),
//           --forzar (enviar un pedido marcado "para revisar").
import { mkdir, writeFile } from "node:fs/promises";
import { getDb } from "@/lib/db";
import { getAllStock, getOrderDetail, listOrders, markShipped, setStock } from "@/lib/db/admin";
import { formatInvoiceNumber } from "@/lib/db/invoices";
import { findOrderIdByNumber } from "@/lib/db/orders";
import { generateLabel, getEnviaConfig, rateShipment } from "@/lib/envia";
import { notifyShipped, shipmentInputForOrder } from "@/lib/fulfillment";
import { renderInvoicePdf } from "@/lib/invoice-pdf";
import { formatEUR } from "@/lib/money";
import { products } from "@/lib/products";

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith("--")));
const [command = "pendientes", ...rest] = args.filter((a) => !a.startsWith("--"));

const db = getDb();

const fecha = (d: Date | null) =>
  d
    ? new Intl.DateTimeFormat("es-ES", { timeZone: "Europe/Madrid", dateStyle: "short", timeStyle: "short" }).format(d)
    : "—";

function fail(message: string): never {
  console.error(`✗ ${message}`);
  process.exit(1);
}

/** El email al cliente necesita Resend: sin clave el aviso solo se imprimiría en consola y el cliente no se enteraría. */
function checkEmailReady() {
  if (flags.has("--sin-email")) return;
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) {
    fail(
      "Faltan RESEND_API_KEY y/o EMAIL_FROM en .env.local, así que no se podría avisar al cliente. Añádelas (cópialas de Vercel) o usa --sin-email.",
    );
  }
}

async function orderIdFromArg(raw: string | undefined): Promise<string> {
  const number = Number(raw);
  if (!raw || !Number.isInteger(number)) fail("Indica el número de pedido, por ejemplo: npm run pedidos -- ver 1002");
  const id = await findOrderIdByNumber(db, number);
  if (!id) fail(`No existe el pedido ${number}.`);
  return id;
}

async function showList(filter: "to-ship" | "shipped" | "all") {
  const rows = await listOrders(db, filter);
  if (rows.length === 0) {
    console.log(filter === "to-ship" ? "No hay pedidos pagados pendientes de enviar." : "No hay pedidos.");
    return;
  }
  for (const o of rows) {
    const detail = await getOrderDetail(db, o.id);
    const units = detail?.items.reduce((s, i) => s + i.quantity, 0) ?? 0;
    const estado =
      o.status !== "paid" ? o.status : o.shippedAt ? `enviado ${fecha(o.shippedAt)} · ${o.carrier} ${o.trackingNumber}` : "pagado, sin enviar";
    console.log(
      `#${o.number} · ${fecha(o.paidAt ?? o.createdAt)} · ${o.name ?? "?"} · ${o.shipPostalCode ?? ""} ${o.shipCity ?? ""} · ${units} ud. · ${formatEUR(o.totalCents)} · ${estado}${o.needsReview ? " · ⚠ REVISAR" : ""}`,
    );
  }
  console.log(`\n${rows.length} pedido(s).`);
}

async function showOrder(raw: string | undefined) {
  const id = await orderIdFromArg(raw);
  const data = await getOrderDetail(db, id);
  if (!data) fail("Pedido no encontrado.");
  const { order, items, invoice } = data;
  console.log(`Pedido #${order.number} · ${order.status}${order.needsReview ? " · ⚠ REVISAR (stock o importe)" : ""}`);
  console.log(`Creado: ${fecha(order.createdAt)} · Pagado: ${fecha(order.paidAt)} · Referencia banco: ${order.paymentRef ?? "—"}`);
  console.log(`Cliente: ${order.name} · ${order.email} · ${order.phone}`);
  console.log(
    `Entrega: ${order.shipLine1}${order.shipLine2 ? `, ${order.shipLine2}` : ""}, ${order.shipPostalCode} ${order.shipCity} (${order.shipState})`,
  );
  for (const i of items) console.log(`  ${i.quantity} × ${i.name} · ${formatEUR(i.unitPriceCents)}`);
  console.log(
    `Subtotal ${formatEUR(order.subtotalCents)} + envío ${formatEUR(order.shippingCents)} = ${formatEUR(order.totalCents)}`,
  );
  console.log(`Factura: ${invoice ? formatInvoiceNumber(invoice.series, invoice.number) : "—"}`);
  console.log(
    order.shippedAt
      ? `Enviado: ${fecha(order.shippedAt)} · ${order.carrier} · seguimiento ${order.trackingNumber}${order.labelUrl ? `\nEtiqueta: ${order.labelUrl}` : ""}`
      : "Envío: pendiente",
  );
}

async function makeLabel(raw: string | undefined) {
  const id = await orderIdFromArg(raw);
  const data = await getOrderDetail(db, id);
  if (!data) fail("Pedido no encontrado.");
  const { order, items } = data;

  if (order.status !== "paid") fail(`El pedido #${order.number} no está pagado (estado: ${order.status}).`);
  if (order.trackingNumber || order.shippedAt) {
    fail(`El pedido #${order.number} ya tiene envío (${order.carrier} ${order.trackingNumber}). No se genera otra etiqueta.`);
  }
  if (order.needsReview && !flags.has("--forzar")) {
    fail(`El pedido #${order.number} está marcado para REVISAR (sin stock suficiente o importe distinto). Compruébalo y usa --forzar si procede.`);
  }

  const config = getEnviaConfig();
  if (!config) fail("Envia no está configurado: faltan ENVIA_API_KEY, ENVIA_CARRIER y/o ENVIA_SERVICE en .env.local (mira `npm run envia:probar`).");

  const input = shipmentInputForOrder(order, items);
  console.log(
    `Pedido #${order.number} → ${order.name}, ${order.shipPostalCode} ${order.shipCity} · ${input.weightGrams / 1000} kg · valor declarado ${formatEUR(input.declaredValueCents)}`,
  );
  console.log(`Transportista: ${config.carrier} / ${config.service} · entorno Envia: ${config.env}`);

  const rates = await rateShipment(config, input);
  const first = rates[0] as Record<string, unknown> | undefined;
  const price = typeof first?.totalPrice === "number" ? `${first.totalPrice} ${first.currency ?? "EUR"}` : JSON.stringify(first ?? rates).slice(0, 200);
  console.log(`Coste del envío según Envia: ${price}`);

  if (!flags.has("--confirmar")) {
    console.log(
      `\nSimulación: no se ha generado nada. Para generar la etiqueta (esto COBRA en Envia, entorno ${config.env}) repite con --confirmar:\n  npm run pedidos -- etiqueta ${order.number} --confirmar`,
    );
    return;
  }
  if (order.email) checkEmailReady();

  const label = await generateLabel(config, input);
  const carrier = label.carrier.toUpperCase();
  const shipped = await markShipped(db, id, { carrier, trackingNumber: label.trackingNumber, labelUrl: label.labelUrl });
  console.log(`✓ Etiqueta generada · ${carrier} · seguimiento ${label.trackingNumber}`);
  console.log(`  PDF de la etiqueta: ${label.labelUrl}`);
  if (!shipped) {
    console.error("✗ La etiqueta ya está pagada en Envia pero el pedido NO se pudo marcar como enviado. Guarda estos datos y usa `enviado`:");
    console.error(`  npm run pedidos -- enviado ${order.number} "${carrier}" ${label.trackingNumber}`);
    process.exit(1);
  }
  console.log("✓ Pedido marcado como enviado.");
  if (flags.has("--sin-email") || !order.email) return console.log("  (no se avisó al cliente)");
  console.log((await notifyShipped(db, id, carrier, label.trackingNumber)) ? "✓ Cliente avisado por email." : "✗ El email al cliente falló: el pedido ya está enviado; avísale a mano.");
}

async function manualShipped(raw: string | undefined, carrier: string | undefined, tracking: string | undefined) {
  const id = await orderIdFromArg(raw);
  if (!carrier || !tracking) fail('Uso: npm run pedidos -- enviado 1002 "Correos Express" 0123456789');
  if (carrier.length > 40 || tracking.length > 60) fail("Transportista o número de seguimiento demasiado largos.");
  const data = await getOrderDetail(db, id);
  if (!data) fail("Pedido no encontrado.");
  if (data.order.status !== "paid") fail(`El pedido #${data.order.number} no está pagado (estado: ${data.order.status}).`);
  if (data.order.email) checkEmailReady();

  const shipped = await markShipped(db, id, { carrier, trackingNumber: tracking });
  if (!shipped) fail("No se pudo marcar el pedido como enviado.");
  console.log(`✓ Pedido #${data.order.number} marcado como enviado (${carrier} ${tracking}).`);
  if (flags.has("--sin-email") || !data.order.email) return console.log("  (no se avisó al cliente)");
  console.log((await notifyShipped(db, id, carrier, tracking)) ? "✓ Cliente avisado por email." : "✗ El email al cliente falló: avísale a mano.");
}

async function saveInvoice(raw: string | undefined) {
  const id = await orderIdFromArg(raw);
  const data = await getOrderDetail(db, id);
  if (!data) fail("Pedido no encontrado.");
  if (!data.invoice) fail(`El pedido #${data.order.number} no tiene factura (¿está pagado?).`);
  const number = formatInvoiceNumber(data.invoice.series, data.invoice.number);
  const pdf = await renderInvoicePdf(data.invoice, data.order, data.items);
  await mkdir("facturas", { recursive: true });
  const file = `facturas/factura-${number}.pdf`;
  await writeFile(file, pdf);
  console.log(`✓ Factura ${number} guardada en ${file}`);
}

async function stockCommand(slug: string | undefined, quantity: string | undefined) {
  if (!slug) {
    const stock = await getAllStock(db, products.map((p) => p.slug));
    for (const p of products) console.log(`${p.slug}: ${stock.get(p.slug) ?? 0} ud.`);
    return;
  }
  if (!products.some((p) => p.slug === slug)) fail(`Producto desconocido: ${slug}. Opciones: ${products.map((p) => p.slug).join(", ")}`);
  if (!quantity || !/^\d{1,6}$/.test(quantity)) fail("Indica las unidades (número entero), por ejemplo: npm run pedidos -- stock aove-picual-500ml 80");
  await setStock(db, slug, Number(quantity));
  console.log(`✓ Stock de ${slug}: ${quantity} ud.`);
}

switch (command) {
  case "pendientes":
    await showList("to-ship");
    break;
  case "enviados":
    await showList("shipped");
    break;
  case "todos":
    await showList("all");
    break;
  case "ver":
    await showOrder(rest[0]);
    break;
  case "etiqueta":
    await makeLabel(rest[0]);
    break;
  case "enviado":
    await manualShipped(rest[0], rest[1], rest[2]);
    break;
  case "factura":
    await saveInvoice(rest[0]);
    break;
  case "stock":
    await stockCommand(rest[0], rest[1]);
    break;
  default:
    fail(`Comando desconocido: ${command}. Mira la cabecera de scripts/pedidos.mts para ver los comandos.`);
}
process.exit(0);
