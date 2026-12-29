// Prueba de humo de la base de datos con Postgres embebido (PGlite): no necesita servidor.
// Aplica las migraciones reales de ./drizzle y ejercita la lógica de pedidos y stock.
// Ejecutar con: npm run db:smoke
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import {
  createPendingOrder,
  expireOrder,
  failPendingOrder,
  getStock,
  markOrderPaid,
  type Database,
} from "@/lib/db/orders";
import { renderOrderConfirmation } from "@/lib/email-templates";
import { formatInvoiceNumber, issueInvoice } from "@/lib/db/invoices";
import { pdfSafe, renderInvoicePdf } from "@/lib/invoice-pdf";
import { sendOrderEmails } from "@/lib/order-emails";
import { getIssuer } from "@/lib/site";
import { isFarZone, parcelWeightGrams, SHIPPING_BASE_CENTS, SHIPPING_FAR_CENTS, SHIPPING_STEP_CENTS, shippingCents } from "@/lib/shipping";
import { splitVat } from "@/lib/tax";
import { createCipheriv, createHmac } from "node:crypto";
import { createCheckout } from "@/lib/checkout";
import { parseCustomer } from "@/lib/customer";
import {
  buildEnviaConfig,
  buildShipmentRequest,
  destinationAddress,
  buildPickupRequest,
  EnviaError,
  generateLabel,
  parsePickupResponse,
  normalizePhone,
  originAddress,
  provinceCode,
  splitStreet,
} from "@/lib/envia";
import { claimPickup, confirmPickup, listPickupCandidates, listRequestedPickups, markShipped, releasePickup } from "@/lib/db/admin";
import { notifyShipped, requestPickup, shipmentInputForOrder } from "@/lib/fulfillment";
import { nextPickupDay, parsePickupWindow, pickupDateError } from "@/lib/pickup";
import { stockDisplay } from "@/lib/stock-label";
import { handleNotification } from "@/lib/redsys-notification";
import {
  buildPaymentForm,
  getRedsysConfig,
  isAuthorized,
  orderNumberFromRef,
  orderRef,
  signParameters,
  verifyNotification,
  type RedsysConfig,
} from "@/lib/redsys";
import { ca } from "@/lib/i18n/ca";
import { pickLocaleFromHeader } from "@/lib/i18n/config";
import { es } from "@/lib/i18n/es";
import { legalCa } from "@/lib/i18n/legal/ca";
import { legalEs } from "@/lib/i18n/legal/es";
import { formatEUR } from "@/lib/money";
import { localizeProduct, products } from "@/lib/products";
import { seedStock } from "@/lib/db/seed";
import * as schema from "@/lib/db/schema";
import { orders } from "@/lib/db/schema";

const db = drizzle(new PGlite(), { schema });
await migrate(db, { migrationsFolder: "./drizzle" });
const d = db as unknown as Database;

// Datos de cliente válidos (los pide la tienda en el formulario, el banco no los recoge).
const customer = {
  name: "Cliente Prueba",
  email: "cliente@example.com",
  phone: "600123123",
  line1: "Calle Falsa 1",
  city: "Jaén",
  state: "Jaén",
  postalCode: "23001",
  country: "ES",
};
const create = async (input: Parameters<typeof createPendingOrder>[1]) =>
  (await createPendingOrder(d, { customer, ...input })).id;

const PICUAL = "aove-picual-500ml";
const item = (quantity: number) => ({ slug: PICUAL, name: "AOVE Picual · 500 ml", unitPriceCents: 1190, quantity });
const paid = (totalCents: number) => ({ amountTotalCents: totalCents, paymentRef: "123456" });
const stockOf = async () => (await getStock(d, [PICUAL])).get(PICUAL);

// 1. Seed: crea el stock y no lo pisa al repetirse
await seedStock(d);
assert.equal(await stockOf(), 120);
await seedStock(d);
assert.equal(await stockOf(), 120, "el seed no debe resetear el stock");
console.log("✓ seed idempotente");

// 2. Pedido pendiente -> pagado descuenta stock
const id1 = await create({ items: [item(2)], subtotalCents: 2380, shippingCents: 495 });
assert.equal(await stockOf(), 120, "un pedido pendiente no descuenta stock");
const r1 = await markOrderPaid(d, id1, paid(2875));
assert.deepEqual(r1, { processed: true, orderId: id1, needsReview: false });
assert.equal(await stockOf(), 118);
const [o1] = await db.select().from(orders).where(eq(orders.id, id1));
assert.equal(o1.status, "paid");
assert.equal(o1.email, "cliente@example.com");
assert.equal(o1.shipCity, "Jaén", "la dirección se guarda al crear el pedido y el pago no la borra");
assert.equal(o1.paymentRef, "123456");
assert.ok(o1.number >= 1001, "número de pedido legible");
console.log("✓ pago confirma el pedido y descuenta stock");

// 3. Notificación duplicada del banco: no vuelve a descontar
const r2 = await markOrderPaid(d, id1, paid(2875));
assert.deepEqual(r2, { processed: false });
assert.equal(await stockOf(), 118, "el reintento del webhook no debe descontar dos veces");
console.log("✓ webhook idempotente");

// 4. Importe distinto al esperado -> a revisión
const id2 = await create({ items: [item(1)], subtotalCents: 1190, shippingCents: 495 });
const r3 = await markOrderPaid(d, id2, paid(999));
assert.equal(r3.processed && r3.needsReview, true);
console.log("✓ importe inesperado marca needs_review");

// 5. Venta de más (stock negativo) -> cobrado pero a revisión
const id3 = await create({ items: [item(500)], subtotalCents: 595000, shippingCents: 0 });
const r4 = await markOrderPaid(d, id3, paid(595000));
assert.equal(r4.processed && r4.needsReview, true);
assert.ok((await stockOf())! < 0);
console.log("✓ sobreventa marca needs_review");

// 6. Caducado / fallido no se pueden pagar después
const id4 = await create({ items: [item(1)], subtotalCents: 1190, shippingCents: 495 });
await expireOrder(d, id4);
assert.deepEqual(await markOrderPaid(d, id4, paid(1685)), { processed: false });
const id5 = await create({ items: [item(1)], subtotalCents: 1190, shippingCents: 495 });
await failPendingOrder(d, id5);
assert.deepEqual(await markOrderPaid(d, id5, paid(1685)), { processed: false });
console.log("✓ pedidos caducados/fallidos no se confirman");

// 7. Emails: se envían una sola vez, con idempotency key, y el HTML escapa datos del cliente
process.env.RESEND_API_KEY = "re_test_123";
process.env.EMAIL_FROM = "Tienda <pedidos@example.com>";
process.env.ORDERS_NOTIFY_EMAIL = "dueno@example.com";
const issuer = { legalName: "Aceites de Prueba S.L.", taxId: "B12345678", address: "Calle Olivo 1, 23001 Jaén" };
const sent: {
  to: string;
  subject: string;
  key: string | null;
  attachments?: { filename: string; content: string }[];
}[] = [];
let failNext = false;
globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
  if (failNext) {
    return new Response(JSON.stringify({ name: "application_error", message: "boom", statusCode: 500 }), {
      status: 500,
    });
  }
  const body = JSON.parse(String(init?.body));
  const headers = new Headers(init?.headers);
  sent.push({
    to: Array.isArray(body.to) ? body.to[0] : body.to,
    subject: body.subject,
    key: headers.get("idempotency-key"),
    attachments: body.attachments,
  });
  return new Response(JSON.stringify({ id: "email_1" }), { status: 200 });
}) as typeof fetch;

const id6 = await create({
  items: [item(1)],
  subtotalCents: 1190,
  shippingCents: 495,
  customer: { ...customer, name: "<b>Ana</b>" },
});
await markOrderPaid(d, id6, paid(1685));
failNext = true;
await assert.rejects(() => sendOrderEmails(d, id6, issuer), /Resend/);
assert.equal(
  (await db.select().from(orders).where(eq(orders.id, id6)))[0].emailsSentAt,
  null,
  "si falla, queda pendiente",
);
failNext = false;
await sendOrderEmails(d, id6, issuer);
assert.equal(sent.length, 2, "cliente + dueño");
assert.deepEqual(
  sent.map((s) => s.to),
  ["cliente@example.com", "dueno@example.com"],
);
assert.equal(sent[0].key, `order-confirmation/${id6}`);
assert.equal(sent[1].key, `order-owner/${id6}`);
assert.notEqual((await db.select().from(orders).where(eq(orders.id, id6)))[0].emailsSentAt, null);
await sendOrderEmails(d, id6, issuer);
assert.equal(sent.length, 2, "no reenvía");
const [o6] = await db.select().from(orders).where(eq(orders.id, id6));
const mail = renderOrderConfirmation(o6, [{ name: "AOVE Picual · 500 ml", unitPriceCents: 1190, quantity: 1 }]);
assert.ok(!mail.html.includes("<b>Ana</b>") && mail.html.includes("&lt;b&gt;Ana&lt;/b&gt;"), "HTML escapado");
assert.ok(mail.text.includes("11,90") && mail.text.includes("16,85"), "importes en euros");
assert.ok(mail.subject.includes(String(o6.number)));
console.log("✓ emails: una sola vez, idempotency key, reintento tras fallo y HTML escapado");

// El email al cliente lleva la factura en PDF adjunta
const att = sent[0].attachments?.[0];
assert.ok(att && /^factura-F\d{4}-000001\.pdf$/.test(att.filename), "factura adjunta con nº 000001");
assert.equal(Buffer.from(att.content, "base64").subarray(0, 5).toString(), "%PDF-");
assert.equal(sent[1].attachments, undefined, "el aviso al dueño no lleva adjunto");
console.log("✓ el email al cliente adjunta la factura en PDF");

// 8. Facturas: correlativas, sin huecos, idempotentes, con IVA desglosado
const inv1 = await db.query.invoices.findFirst({ where: (t, { eq: e }) => e(t.orderId, id6) });
assert.ok(inv1);
assert.equal(inv1.number, 1);
assert.deepEqual(splitVat(1685), { baseCents: 1620, taxCents: 65 });
assert.equal(inv1.baseCents + inv1.taxCents, inv1.totalCents);
assert.equal(inv1.totalCents, 1685);
assert.equal(inv1.vatRateBps, 400);

const invA = await issueInvoice(d, id1, issuer); // id1 está pagado
assert.equal(invA.number, 2);
assert.equal((await issueInvoice(d, id1, issuer)).number, 2, "idempotente: misma factura");

const unpaid = await create({ items: [item(1)], subtotalCents: 1190, shippingCents: 495 });
await assert.rejects(() => issueInvoice(d, unpaid, issuer), /no está pagado/);
const invB = await issueInvoice(d, id2, issuer); // id2 está pagado (needs_review)
assert.equal(invB.number, 3, "el intento fallido no consume número (sin huecos)");

// Dos facturas lanzadas a la vez: números distintos y consecutivos (PGlite serializa las transacciones,
// así que esto no prueba el bloqueo de filas de un Postgres real)
const idX = await create({ items: [item(1)], subtotalCents: 1190, shippingCents: 495 });
const idY = await create({ items: [item(1)], subtotalCents: 1190, shippingCents: 495 });
await markOrderPaid(d, idX, paid(1685));
await markOrderPaid(d, idY, paid(1685));
const [invX, invY] = await Promise.all([issueInvoice(d, idX, issuer), issueInvoice(d, idY, issuer)]);
assert.deepEqual([invX.number, invY.number].sort(), [4, 5]);

// Una serie nueva por año
const invNY = await issueInvoice(d, id3, issuer, new Date("2031-01-02T10:00:00Z"));
assert.equal(formatInvoiceNumber(invNY.series, invNY.number), "F2031-000001");
console.log("✓ facturas: correlativas, sin huecos, idempotentes y serie anual");

// 9. PDF: se genera aunque el cliente tenga caracteres fuera de Latin-1
const [o2] = await db.select().from(orders).where(eq(orders.id, id2));
const pdf = await renderInvoicePdf(invB, { ...o2, name: "Łukasz 日本 García" }, [
  { name: "AOVE Picual · 500 ml", unitPriceCents: 1190, quantity: 1 },
]);
assert.equal(Buffer.from(pdf.subarray(0, 5)).toString(), "%PDF-");
assert.ok(pdf.byteLength > 1000);
assert.equal(pdfSafe("Łukasz García €"), "?ukasz García €");
console.log("✓ PDF de factura generado");

// 10. Con los datos fiscales sin completar no se factura
assert.throws(() => getIssuer({ legalName: "Empresa SL", taxId: "", address: "Calle 1" }), /Datos fiscales sin completar/);
assert.throws(() => getIssuer({ legalName: "Empresa SL", taxId: "[NIF]", address: "Calle 1" }), /Datos fiscales sin completar/);
assert.match(getIssuer().taxId, /^[A-Z]\d{7}[A-Z0-9]$/, "los datos fiscales reales de site.ts están completos");
console.log("✓ no se factura con datos fiscales vacíos o de ejemplo, y los reales están completos");

// 11. Idiomas: español y catalán tienen la misma estructura y no se pierde ninguna variable ni enlace
const shape = (v: unknown): unknown => {
  if (typeof v === "function") return `fn/${v.length}`;
  if (typeof v === "string") return "str";
  if (Array.isArray(v)) return v.map(shape);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, shape(x)]));
  return typeof v;
};
const strings = (v: unknown): string[] =>
  typeof v === "string"
    ? [v]
    : Array.isArray(v)
      ? v.flatMap(strings)
      : v && typeof v === "object"
        ? Object.values(v).flatMap(strings)
        : [];
const tokens = (s: string) =>
  [...s.matchAll(/\{\{\w+\}\}|\]\(\/[\w-]*\)|\[[A-ZÁÉÍÓÚÀÈÒ' ,.:\-ÜÏÇ0-9]+\]|`[^`]+`|\*\*/g)].map((m) => m[0]).sort().join("|");

assert.deepEqual(shape(ca), shape(es), "diccionarios con las mismas claves");
assert.deepEqual(shape(legalCa), shape(legalEs), "textos legales con la misma estructura");
const [esLegal, caLegal] = [strings(legalEs), strings(legalCa)];
assert.equal(esLegal.length, caLegal.length);
esLegal.forEach((s, i) => {
  const [a, b] = [tokens(s), tokens(caLegal[i])];
  // Los textos [INDICAR ...] se traducen, así que solo se comparan variables, enlaces, código y negritas
  const core = (t: string) => t.split("|").filter((x) => !/^\[[A-Z]/.test(x)).join("|");
  assert.equal(core(b), core(a), `variables/enlaces distintos en: ${s.slice(0, 50)}`);
});
const [esUi, caUi] = [strings(es), strings(ca)];
const same = esUi.filter((s, i) => s === caUi[i]).length;
assert.ok(same / esUi.length < 0.15, `demasiados textos sin traducir al catalán (${same}/${esUi.length})`);
assert.ok(strings(ca.invoice).every((s) => pdfSafe(s) === s), "la factura en catalán solo usa caracteres válidos del PDF");
console.log(`✓ i18n: es/ca con la misma estructura (${esUi.length} textos de interfaz, ${esLegal.length} legales)`);

assert.equal(pickLocaleFromHeader("ca-ES,ca;q=0.9,es;q=0.8"), "ca");
assert.equal(pickLocaleFromHeader("es-ES,es;q=0.9,ca;q=0.5"), "es");
assert.equal(pickLocaleFromHeader("es;q=0.4,ca;q=0.9"), "ca", "gana la mayor preferencia");
assert.equal(pickLocaleFromHeader("en-US,en;q=0.9"), "es", "idiomas no soportados -> español");
assert.equal(pickLocaleFromHeader(null), "es");
assert.equal(formatEUR(1190, "ca"), formatEUR(1190, "es"));
assert.equal(localizeProduct(products[0], "ca").name, "Oli d'oliva verge extra Aspasia");
console.log("✓ detección de idioma y catálogo traducido");

// Pedido en catalán: email y factura en catalán
const idCa = await create({ items: [item(1)], subtotalCents: 1190, shippingCents: 495, locale: "ca" });
await markOrderPaid(d, idCa, paid(1685));
const sentBefore = sent.length;
await sendOrderEmails(d, idCa, issuer);
assert.match(sent[sentBefore].subject, /^Confirmació de la teva comanda/);
assert.match(sent[sentBefore].attachments?.[0].filename ?? "", /^factura-F\d{4}-\d{6}\.pdf$/);
const [oCa] = await db.select().from(orders).where(eq(orders.id, idCa));
assert.equal(oCa.locale, "ca");
const mailCa = renderOrderConfirmation(oCa, [item(1)]);
assert.ok(mailCa.html.includes('lang="ca"') && mailCa.text.includes("Gràcies per comprar"));
const invCa = await db.query.invoices.findFirst({ where: (t, { eq: e }) => e(t.orderId, idCa) });
assert.ok(invCa);
const pdfCa = await renderInvoicePdf(invCa, oCa, [item(1)]);
assert.equal(Buffer.from(pdfCa.subarray(0, 5)).toString(), "%PDF-");
console.log("✓ pedido en catalán: email y factura en catalán");

// 12. Panel de administración: listados, envío, stock y sesión
const adminOrders = await import("@/lib/db/admin");
const toShip = await adminOrders.listOrders(d, "to-ship");
assert.ok(toShip.length > 0 && toShip.every((o) => o.status === "paid" && o.shippedAt === null), "por enviar: solo pagados sin enviar");
assert.ok((await adminOrders.listOrders(d, "all")).some((o) => o.status !== "paid"), "todos incluye pendientes/caducados");
assert.equal(adminOrders.parseOrderFilter("loquesea"), "to-ship");
assert.equal(adminOrders.parseOrderFilter("shipped"), "shipped");

assert.equal(await adminOrders.markShipped(d, unpaid, { carrier: "GLS", trackingNumber: "X1" }), null, "no se envía lo no pagado");
const shipped1 = await adminOrders.markShipped(d, id1, { carrier: "GLS", trackingNumber: "ABC123" });
assert.ok(shipped1?.shippedAt && shipped1.carrier === "GLS" && shipped1.trackingNumber === "ABC123");
const corrected = await adminOrders.markShipped(d, id1, { carrier: "SEUR", trackingNumber: "ZZZ9" });
assert.equal(corrected?.carrier, "SEUR");
assert.equal(corrected?.shippedAt?.getTime(), shipped1.shippedAt.getTime(), "corregir no cambia la fecha de envío");
assert.ok(!(await adminOrders.listOrders(d, "to-ship")).some((o) => o.id === id1), "enviado sale de 'por enviar'");
assert.ok((await adminOrders.listOrders(d, "shipped")).some((o) => o.id === id1), "enviado aparece en 'enviados'");
const detail = await adminOrders.getOrderDetail(d, id1);
assert.ok(detail && detail.items.length === 1 && detail.invoice?.orderId === id1, "detalle con líneas y factura");
assert.equal(await adminOrders.getOrderDetail(d, "00000000-0000-0000-0000-000000000000"), null);

await adminOrders.setStock(d, PICUAL, 77);
assert.equal(await stockOf(), 77);
await adminOrders.setStock(d, "aove-bag-in-box-2l", 5);
const all = await adminOrders.getAllStock(d, products.map((p) => p.slug));
assert.equal(all.get(PICUAL), 77);
assert.equal(all.get("aove-bag-in-box-2l"), 5);
console.log("✓ panel: listados, envío (corregible), detalle y stock");

const { renderShippedEmail } = await import("@/lib/email-templates");
const shipMail = renderShippedEmail({ ...o6, name: "<b>Ana</b>" }, { carrier: "GLS", trackingNumber: "ABC<1>" });
assert.ok(shipMail.subject.includes(String(o6.number)) && shipMail.text.includes("ABC<1>"));
assert.ok(!shipMail.html.includes("<b>Ana</b>") && shipMail.html.includes("ABC&lt;1&gt;"), "HTML del envío escapado");
const shipMailCa = renderShippedEmail({ ...oCa }, { carrier: "SEUR", trackingNumber: "1" });
assert.match(shipMailCa.subject, /ja és de camí/);
console.log("✓ email de envío en español y catalán, con HTML escapado");

// Panel con usuarios: contraseñas, bloqueo, sesiones, cambios de cuenta y registro de actividad.
{
  const auth = await import("@/lib/admin/auth");
  const stored = await auth.hashPassword("una contraseña larga");
  assert.match(stored, /^scrypt\$16384\$8\$1\$/);
  assert.ok(!stored.includes("una contraseña larga"), "el hash no contiene la contraseña");
  assert.ok(await auth.verifyPassword("una contraseña larga", stored));
  assert.ok(!(await auth.verifyPassword("otra", stored)));
  assert.ok(!(await auth.verifyPassword("x", "basura")) && !(await auth.verifyPassword("x", "scrypt$1$2$3$4")));
  assert.notEqual(stored, await auth.hashPassword("una contraseña larga"), "cada hash lleva su propia sal");
  assert.ok(auth.passwordProblem("corta") && auth.passwordProblem("aaaaaaaaaaaa") && auth.passwordProblem("mi-eric-2031-x", "eric"));
  assert.equal(auth.passwordProblem("frase larga de prueba"), null);
  assert.match(auth.generateTempPassword(), /^[a-zA-Z2-9]{4}-[a-zA-Z2-9]{4}-[a-zA-Z2-9]{4}$/);

  // Altas
  assert.ok(!(await auth.createStaffUser(d, { username: "a b", displayName: "X Y", role: "staff" })).ok, "usuario con espacios rechazado");
  assert.ok(!(await auth.createStaffUser(d, { username: "ana", displayName: "", role: "staff" })).ok, "sin nombre rechazado");
  const eric = await auth.createStaffUser(d, { username: " Eric ", displayName: "Eric C.", role: "owner" });
  assert.ok(eric.ok && eric.user.username === "eric" && eric.user.mustChangePassword);
  const ana = await auth.createStaffUser(d, { username: "ana", displayName: "Ana López", role: "staff" });
  assert.ok(ana.ok);
  assert.ok(!(await auth.createStaffUser(d, { username: "ANA", displayName: "Otra", role: "staff" })).ok, "usuario repetido rechazado");
  if (!eric.ok || !ana.ok) throw new Error("altas");
  const rowsRaw = await db.select().from(schema.staffUsers);
  assert.ok(rowsRaw.every((r) => !r.passwordHash.includes(eric.tempPassword) && !r.passwordHash.includes(ana.tempPassword)));

  // Inicio de sesión y bloqueo
  const t0 = new Date("2031-03-01T10:00:00Z");
  assert.ok((await auth.authenticate(d, "ana", ana.tempPassword, t0)).ok, "contraseña temporal válida");
  assert.ok((await auth.authenticate(d, "ANA", ana.tempPassword, t0)).ok, "usuario sin distinguir mayúsculas");
  assert.deepEqual(await auth.authenticate(d, "nadie", "lo que sea", t0), { ok: false, reason: "invalid" });
  assert.deepEqual(await auth.authenticate(d, "ana", "mal", t0), { ok: false, reason: "invalid" });
  for (let i = 0; i < 3; i++) await auth.authenticate(d, "ana", "mal", t0);
  const locked = await auth.authenticate(d, "ana", "mal", t0);
  assert.ok(!locked.ok && locked.reason === "locked", "5 fallos seguidos bloquean");
  const stillLocked = await auth.authenticate(d, "ana", ana.tempPassword, new Date(t0.getTime() + 60_000));
  assert.ok(!stillLocked.ok && stillLocked.reason === "locked", "con la contraseña buena tampoco entra mientras dura el bloqueo");
  assert.ok((await auth.authenticate(d, "ana", ana.tempPassword, new Date(t0.getTime() + 16 * 60_000))).ok, "pasado el bloqueo vuelve a entrar");
  for (let i = 0; i < 3; i++) await auth.authenticate(d, "ana", "mal", t0);
  await auth.authenticate(d, "ana", ana.tempPassword, t0); // un acierto reinicia la cuenta de fallos
  for (let i = 0; i < 3; i++) await auth.authenticate(d, "ana", "mal", t0);
  assert.ok((await auth.authenticate(d, "ana", ana.tempPassword, t0)).ok, "los fallos no se acumulan entre aciertos");

  // Sesiones
  const s1 = await auth.createSession(d, ana.user.id, t0);
  assert.equal((await auth.getSessionUser(d, s1.token, new Date(t0.getTime() + 3600_000)))?.username, "ana");
  assert.equal(await auth.getSessionUser(d, s1.token, new Date(t0.getTime() + 13 * 3600_000)), null, "sesión caducada");
  assert.equal(await auth.getSessionUser(d, undefined, t0), null);
  assert.equal(await auth.getSessionUser(d, s1.token + "x", t0), null);
  const stored1 = await db.select().from(schema.staffSessions);
  assert.ok(stored1.every((s) => s.tokenHash !== s1.token), "la base de datos solo guarda el hash del código de sesión");
  await auth.destroySession(d, s1.token);
  assert.equal(await auth.getSessionUser(d, s1.token, t0), null, "cerrar sesión la invalida");

  // Cambio de contraseña propio
  const sa = await auth.createSession(d, ana.user.id, t0);
  const sb = await auth.createSession(d, ana.user.id, t0);
  assert.ok(!(await auth.changeOwnPassword(d, ana.user.id, "incorrecta", "contraseña nueva larga", sa.token)).ok);
  assert.ok(!(await auth.changeOwnPassword(d, ana.user.id, ana.tempPassword, "corta", sa.token)).ok, "contraseña nueva débil rechazada");
  assert.ok(!(await auth.changeOwnPassword(d, ana.user.id, ana.tempPassword, ana.tempPassword, sa.token)).ok, "igual a la actual rechazada");
  assert.ok((await auth.changeOwnPassword(d, ana.user.id, ana.tempPassword, "contraseña nueva larga", sa.token)).ok);
  assert.equal((await auth.getSessionUser(d, sa.token, t0))?.mustChangePassword, false);
  assert.equal(await auth.getSessionUser(d, sb.token, t0), null, "las demás sesiones se cierran al cambiar la contraseña");
  assert.ok(!(await auth.authenticate(d, "ana", ana.tempPassword, t0)).ok, "la temporal deja de valer");
  assert.ok((await auth.authenticate(d, "ana", "contraseña nueva larga", t0)).ok);

  // Restablecer y desactivar
  const reset = await auth.resetPassword(d, ana.user.id);
  assert.ok(reset.ok);
  assert.equal(await auth.getSessionUser(d, sa.token, t0), null, "restablecer cierra sus sesiones");
  assert.equal((await auth.findStaffByUsername(d, "ana"))?.mustChangePassword, true);
  assert.ok(!(await auth.setUserActive(d, eric.user.id, false)).ok, "no se puede desactivar al único propietario");
  const sc = await auth.createSession(d, ana.user.id, t0);
  assert.ok((await auth.setUserActive(d, ana.user.id, false)).ok);
  assert.equal(await auth.getSessionUser(d, sc.token, t0), null, "desactivada: su sesión deja de valer");
  assert.ok(!(await auth.authenticate(d, "ana", reset.ok ? reset.tempPassword : "", t0)).ok, "desactivada: no puede entrar");
  assert.ok((await auth.setUserActive(d, ana.user.id, true)).ok);

  // Actividad
  await auth.logActivity(d, { id: ana.user.id, username: "ana" }, "Prueba", { detail: "x" });
  const act = await auth.recentActivity(d, { limit: 5 });
  assert.equal(act[0].username, "ana");
  assert.equal(act[0].action, "Prueba");
}
console.log("✓ panel con usuarios: contraseñas con scrypt, bloqueo, sesiones, cambios y actividad");

// Stock atómico, reserva de etiqueta y búsqueda de pedidos del panel.
{
  const { adjustStock, claimLabel, releaseLabel, listOrders, getOrderCounts } = await import("@/lib/db/admin");
  const slug = "aove-bag-in-box-2l";
  const before = (await getStock(d, [slug])).get(slug) ?? 0;
  assert.equal(await adjustStock(d, slug, 5), before + 5);
  assert.equal(await adjustStock(d, slug, -1000), 0, "el stock nunca baja de 0");
  assert.equal(await adjustStock(d, slug, 3), 3);
  await adminOrders.setStock(d, slug, before);
  assert.equal(await adjustStock(d, "producto-nuevo", 4), 4, "crea la fila si no existía");
  await db.delete(schema.stock).where(eq(schema.stock.slug, "producto-nuevo"));

  const o = await createPendingOrder(d, { items: [{ slug: PICUAL, name: "Picual", unitPriceCents: 1200, quantity: 1 }], subtotalCents: 1200, shippingCents: 495, customer });
  assert.equal(await claimLabel(d, o.id), false, "sin pagar no se reserva");
  await markOrderPaid(d, o.id, paid(1695));
  assert.equal(await claimLabel(d, o.id), true, "el primero reserva");
  assert.equal(await claimLabel(d, o.id), false, "el segundo clic simultáneo no puede");
  await releaseLabel(d, o.id);
  assert.equal(await claimLabel(d, o.id), true, "liberada, se puede volver a reservar");
  await releaseLabel(d, o.id);

  assert.equal((await listOrders(d, "all", String(o.number))).length, 1, "búsqueda por número");
  assert.equal((await listOrders(d, "all", `#${o.number}`)).length, 1, "búsqueda por #número");
  assert.equal((await listOrders(d, "all", "cliente prueba")).length >= 1, true, "búsqueda por nombre");
  assert.equal((await listOrders(d, "all", "100%_no")).length, 0, "los comodines no se interpretan");
  assert.equal((await listOrders(d, "all", "zzz-no-existe")).length, 0);
  const counts = await getOrderCounts(d);
  assert.ok(counts.toShip >= 1);
}
console.log("✓ stock atómico, reserva de etiqueta (sin doble cobro) y búsqueda de pedidos");

// Interruptor del panel: apagado por defecto (404) y reactivable con ADMIN_PANEL_ENABLED=true.
{
  const { adminEnabled } = await import("@/lib/admin/enabled");
  const { proxy } = await import("@/proxy");
  const { NextRequest } = await import("next/server");
  const saved = process.env.ADMIN_PANEL_ENABLED;
  const admin = (path: string) => proxy(new NextRequest(`https://aspasiaolive.com${path}`, { headers: { host: "aspasiaolive.com" } }));
  delete process.env.ADMIN_PANEL_ENABLED;
  assert.ok(!adminEnabled(), "panel apagado por defecto");
  for (const flag of ["false", "0", "", "yes"]) {
    process.env.ADMIN_PANEL_ENABLED = flag;
    assert.ok(!adminEnabled(), `ADMIN_PANEL_ENABLED=${JSON.stringify(flag)} no lo activa`);
  }
  delete process.env.ADMIN_PANEL_ENABLED;
  for (const path of ["/admin", "/admin/login", "/admin/stock", "/admin/personas", "/admin/pedidos/1"]) {
    assert.equal(admin(path).status, 404, `${path} responde 404 con el panel apagado`);
  }
  assert.notEqual(admin("/es").status, 404, "la tienda sigue funcionando");
  process.env.ADMIN_PANEL_ENABLED = "true";
  assert.ok(adminEnabled());
  const res = admin("/admin/login");
  assert.notEqual(res.status, 404, "activado: /admin existe");
  assert.equal(res.headers.get("cache-control"), "no-store", "el panel no se cachea");
  assert.match(res.headers.get("x-robots-tag") ?? "", /noindex/);
  if (saved === undefined) delete process.env.ADMIN_PANEL_ENABLED; else process.env.ADMIN_PANEL_ENABLED = saved;
}
console.log("✓ panel de administración desactivado por defecto (404) y reactivable con ADMIN_PANEL_ENABLED=true");

// ---------------------------------------------------------------------------------------------
// 12. Pasarela del banco (Redsys)
// ---------------------------------------------------------------------------------------------
// Clave de prueba inventada (24 bytes en Base64); la real la entrega el banco.
const redsys: RedsysConfig = {
  merchantCode: "999008881",
  terminal: "1",
  secretKey: Buffer.from("0123456789abcdefghijklmn").toString("base64"),
  env: "test",
};
const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64");

// Implementación independiente de la firma, escrita aparte para contrastar la del módulo
function referenceSignature(paramsB64: string, order: string, keyB64: string) {
  const cipher = createCipheriv("des-ede3-cbc", Buffer.from(keyB64, "base64"), Buffer.alloc(8));
  cipher.setAutoPadding(false);
  const padded = Buffer.concat([Buffer.from(order), Buffer.alloc((8 - (order.length % 8)) % 8)]);
  const opKey = Buffer.concat([cipher.update(padded), cipher.final()]);
  return createHmac("sha256", opKey).update(paramsB64).digest("base64");
}

assert.equal(orderRef(1001), "000000001001");
assert.equal(orderNumberFromRef("000000001001"), 1001);
assert.equal(orderNumberFromRef("1001"), null);
assert.equal(orderNumberFromRef("00000000100a"), null);
assert.equal(orderNumberFromRef("000000000000"), null);

const form = buildPaymentForm(
  { orderNumber: 1001, amountCents: 1685, lang: "ca", description: "Pedido ñandú · 1", holderName: "José Pérez", siteUrl: "https://aspasiaolive.es/" },
  redsys,
);
assert.equal(form.url, "https://sis-t.redsys.es:25443/sis/realizarPago");
assert.equal(form.fields.Ds_SignatureVersion, "HMAC_SHA256_V1");
const sentParams = JSON.parse(Buffer.from(form.fields.Ds_MerchantParameters, "base64").toString());
assert.equal(sentParams.DS_MERCHANT_AMOUNT, "1685");
assert.equal(sentParams.DS_MERCHANT_ORDER, "000000001001");
assert.equal(sentParams.DS_MERCHANT_CURRENCY, "978");
assert.equal(sentParams.DS_MERCHANT_TRANSACTIONTYPE, "0");
assert.equal(sentParams.DS_MERCHANT_CONSUMERLANGUAGE, "003");
assert.equal(sentParams.DS_MERCHANT_MERCHANTURL, "https://aspasiaolive.es/api/redsys/notificacion");
assert.equal(sentParams.DS_MERCHANT_URLOK, "https://aspasiaolive.es/ca/checkout/exito");
assert.equal(sentParams.DS_MERCHANT_URLKO, "https://aspasiaolive.es/ca/carrito");
assert.ok(/^[\x20-\x7e]*$/.test(Buffer.from(form.fields.Ds_MerchantParameters, "base64").toString()), "JSON en ASCII puro");
assert.equal(form.fields.Ds_Signature, referenceSignature(form.fields.Ds_MerchantParameters, "000000001001", redsys.secretKey));
assert.throws(() => buildPaymentForm({ orderNumber: 1, amountCents: 0, lang: "es", description: "x", siteUrl: "https://x.es" }, redsys));
assert.equal(buildPaymentForm({ orderNumber: 1, amountCents: 100, lang: "es", description: "x", siteUrl: "https://x.es" }, { ...redsys, env: "live" }).url, "https://sis.redsys.es/sis/realizarPago");
console.log("✓ redsys: petición de pago firmada con todos los campos");

// Notificación como la enviaría el banco (parámetros en Base64, firma en Base64 URL-safe, claves Ds_)
const bankNotification = (over: Record<string, string> = {}, cfg = redsys) => {
  const params = {
    Ds_Date: "11%2F12%2F2026", Ds_Hour: "13%3A40", Ds_Amount: "1685", Ds_Currency: "978", Ds_Order: "000000001001",
    Ds_MerchantCode: cfg.merchantCode, Ds_Terminal: "001", Ds_Response: "0000", Ds_TransactionType: "0",
    Ds_SecurePayment: "1", Ds_AuthorisationCode: "654321", Ds_ConsumerLanguage: "3", ...over,
  };
  const merchantParameters = b64(params);
  const signature = signParameters(merchantParameters, params.Ds_Order, cfg.secretKey)
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return { version: "HMAC_SHA256_V1", merchantParameters, signature };
};

const good = verifyNotification(bankNotification(), redsys);
assert.ok(good.valid && good.params.ds_order === "000000001001" && isAuthorized(good.params));
const upper = bankNotification();
assert.ok(verifyNotification({ ...upper, merchantParameters: b64({ DS_ORDER: "000000001001", DS_RESPONSE: "0000", DS_MERCHANTCODE: "999008881" }), signature: signParameters(b64({ DS_ORDER: "000000001001", DS_RESPONSE: "0000", DS_MERCHANTCODE: "999008881" }), "000000001001", redsys.secretKey) }, redsys).valid, "acepta claves en mayúsculas");
const tampered = bankNotification();
const evil = { ...tampered, merchantParameters: b64({ ...JSON.parse(Buffer.from(tampered.merchantParameters, "base64").toString()), Ds_Amount: "1" }) };
assert.equal(verifyNotification(evil, redsys).valid, false, "parámetros modificados");
assert.equal(verifyNotification({ ...tampered, signature: "AAAA" + tampered.signature.slice(4) }, redsys).valid, false, "firma alterada");
assert.equal(verifyNotification(tampered, { ...redsys, secretKey: Buffer.from("zzzzzzzzzzzzzzzzzzzzzzzz").toString("base64") }).valid, false, "otra clave");
assert.equal(verifyNotification({ ...tampered, version: "HMAC_SHA512_V1" }, redsys).valid, false);
assert.equal(verifyNotification({ version: "HMAC_SHA256_V1", merchantParameters: "no-es-base64-json", signature: "x" }, redsys).valid, false);
assert.equal(verifyNotification({ version: "HMAC_SHA256_V1", merchantParameters: "", signature: "" }, redsys).valid, false);
assert.equal(verifyNotification(bankNotification({}, { ...redsys, merchantCode: "111111111" }), redsys).valid, false, "comercio distinto");
for (const ok of ["0000", "0001", "0099"]) assert.equal(isAuthorized({ ds_response: ok }), true, ok);
for (const bad of ["0101", "0190", "9915", "0900", "0400", "", "abc", "100"]) assert.equal(isAuthorized({ ds_response: bad }), false, bad);
assert.equal(isAuthorized({ ds_response: "0000", ds_currency: "840" }), false, "otra moneda");
assert.equal(isAuthorized({ ds_response: "0000", ds_transactiontype: "3" }), false, "no es un cobro");
console.log("✓ redsys: notificaciones (firma, manipulación, códigos de respuesta)");

// Configuración
const saved = { ...process.env };
delete process.env.REDSYS_MERCHANT_CODE; delete process.env.REDSYS_SECRET_KEY;
assert.throws(() => getRedsysConfig(), /REDSYS_MERCHANT_CODE/);
process.env.REDSYS_MERCHANT_CODE = "999008881"; process.env.REDSYS_SECRET_KEY = "corta";
assert.throws(() => getRedsysConfig(), /formato/);
process.env.REDSYS_SECRET_KEY = redsys.secretKey; process.env.REDSYS_ENV = "produccion";
assert.throws(() => getRedsysConfig(), /REDSYS_ENV/);
process.env.REDSYS_ENV = "live";
assert.deepEqual(getRedsysConfig(), { ...redsys, env: "live" });
Object.assign(process.env, saved);
console.log("✓ redsys: configuración");

// Datos del cliente
const msgs = es.api.customer;
const base = { name: "Ana López", email: "Ana@Example.com", phone: "+34 600 123 123", line1: "Calle Mayor 3", postalCode: "23001", city: "Jaén", state: "Jaén" };
const okCustomer = parseCustomer(base, msgs);
assert.ok(okCustomer.ok && okCustomer.customer.email === "ana@example.com" && okCustomer.customer.country === "ES");
const bad = (over: Record<string, unknown>) => { const r = parseCustomer({ ...base, ...over }, msgs); return r.ok ? null : r.error; };
assert.equal(bad({ name: "Ana" }), msgs.name);
assert.equal(bad({ email: "ana@" }), msgs.email);
assert.equal(bad({ phone: "123" }), msgs.phone);
assert.equal(bad({ phone: "abc123456789" }), msgs.phone);
assert.equal(bad({ line1: "C/1" }), msgs.address);
assert.equal(bad({ postalCode: "2300" }), msgs.postalCode);
assert.equal(bad({ postalCode: "00123" }), msgs.postalCode);
assert.equal(bad({ postalCode: "53000" }), msgs.postalCode);
for (const cp of ["07001", "35001", "38001", "51001", "52001"]) assert.equal(bad({ postalCode: cp }), msgs.peninsulaOnly, cp);
assert.equal(bad({ city: "" }), msgs.city);
assert.equal(bad({ state: "" }), msgs.province);
assert.equal(parseCustomer(null, msgs).ok, false);
console.log("✓ datos del cliente: validación y envíos solo a la península");

// Tarifa de envío: dos zonas por código postal y tramos de 5 kg de paquete (productos + caja)
assert.equal(shippingCents(1200, 1000), SHIPPING_BASE_CENTS, "sin código postal: tarifa general");
for (const cp of ["08001", "17001", "28001", "46001", "48001", "50001", "30001", "4100", "", "abcde"]) {
  assert.equal(shippingCents(1200, 1000, cp), SHIPPING_BASE_CENTS, `zona general: ${cp}`);
}
for (const cp of ["04001", "06001", "10001", "11001", "14001", "15001", "18001", "21001", "23001", "27001", "29001", "32001", "33001", "36001", "41001"]) {
  assert.ok(isFarZone(cp), `zona lejana: ${cp}`);
  assert.equal(shippingCents(1200, 1000, cp), SHIPPING_FAR_CENTS);
}
assert.equal(shippingCents(4800, 4000), SHIPPING_BASE_CENTS, "4 botellas: paquete de 4,5 kg, primer tramo");
assert.equal(shippingCents(6000, 5000), SHIPPING_BASE_CENTS + SHIPPING_STEP_CENTS, "5 botellas: paquete de 5,5 kg, segundo tramo");
assert.equal(shippingCents(6000, 5000, "41001"), SHIPPING_FAR_CENTS + SHIPPING_STEP_CENTS);
assert.equal(shippingCents(12000, 9000), SHIPPING_BASE_CENTS + SHIPPING_STEP_CENTS, "9 botellas: paquete de 9,5 kg, segundo tramo");
assert.equal(shippingCents(12000, 10000), SHIPPING_BASE_CENTS + 2 * SHIPPING_STEP_CENTS, "10 botellas: paquete de 10,5 kg, tercer tramo");
console.log("✓ tarifa de envío por zonas y tramos de peso");

// Flujo completo: carrito -> pedido pendiente -> datos para el banco -> notificación del banco -> pagado
const SITE = "https://aspasiaolive.es";
const cartBody = { items: [{ slug: PICUAL, qty: 2 }], lang: "ca", accepted: true, customer: base };
const stockBefore = await stockOf();

const reject = async (body: unknown) => createCheckout(d, redsys, body, SITE);
assert.equal((await reject({ ...cartBody, accepted: false })).status, 400);
assert.equal((await reject({ ...cartBody, items: [] })).status, 400);
assert.equal((await reject({ ...cartBody, items: [{ slug: "no-existe", qty: 1 }] })).status, 400);
assert.equal((await reject({ ...cartBody, items: [{ slug: PICUAL, qty: 0 }] })).status, 400);
assert.equal((await reject({ ...cartBody, items: [{ slug: PICUAL, qty: 1 }, { slug: PICUAL, qty: 1 }] })).status, 400);
assert.equal((await reject({ ...cartBody, items: [{ slug: PICUAL, qty: 99999 }] })).status, 400);
assert.equal((await reject({ ...cartBody, customer: { ...base, postalCode: "35001" } })).status, 400);
assert.equal((await reject(null)).status, 400);
const catalan = await reject({ ...cartBody, accepted: false });
assert.equal((catalan.body as { error: string }).error, ca.api.termsRequired, "errores en el idioma del cliente");
const noStockCart = { ...cartBody, items: [{ slug: PICUAL, qty: 20 }] };
await db.update(schema.stock).set({ quantity: 3 }).where(eq(schema.stock.slug, PICUAL));
assert.equal((await reject(noStockCart)).status, 409, "sin stock suficiente");
await db.update(schema.stock).set({ quantity: stockBefore! }).where(eq(schema.stock.slug, PICUAL));
assert.equal(await stockOf(), stockBefore, "rechazar un carrito no toca el stock");

const created = await createCheckout(d, redsys, cartBody, SITE);
assert.equal(created.status, 200);
const payForm = (created.body as { redsys: ReturnType<typeof buildPaymentForm> }).redsys;
const asked = JSON.parse(Buffer.from(payForm.fields.Ds_MerchantParameters, "base64").toString());
assert.equal(asked.DS_MERCHANT_AMOUNT, String(2 * products.find((p) => p.slug === PICUAL)!.priceCents + SHIPPING_FAR_CENTS), "el importe sale del catálogo del servidor (Jaén = zona lejana)");
assert.equal(asked.DS_MERCHANT_CONSUMERLANGUAGE, "003");
assert.equal(payForm.fields.Ds_Signature, referenceSignature(payForm.fields.Ds_MerchantParameters, asked.DS_MERCHANT_ORDER, redsys.secretKey));
const refNumber = orderNumberFromRef(asked.DS_MERCHANT_ORDER)!;
const [pending] = await db.select().from(orders).where(eq(orders.number, refNumber));
assert.equal(pending.status, "pending");
assert.equal(pending.email, "ana@example.com");
assert.equal(pending.shipPostalCode, "23001");
assert.equal(pending.locale, "ca");
assert.equal(await stockOf(), stockBefore, "un pedido pendiente no descuenta stock");

const sentBeforeBank = sent.length;
const bank = (over: Record<string, string> = {}) =>
  bankNotification({ Ds_Order: asked.DS_MERCHANT_ORDER, Ds_Amount: asked.DS_MERCHANT_AMOUNT, ...over });

// Notificación manipulada o sin firma: no se paga
assert.equal((await handleNotification(d, redsys, { ...bank(), signature: "x" }, issuer)).status, 400);
assert.equal((await handleNotification(d, redsys, { version: "", merchantParameters: "", signature: "" }, issuer)).status, 400);
// Pago denegado: sigue pendiente
assert.equal((await handleNotification(d, redsys, bank({ Ds_Response: "0190" }), issuer)).status, 200);
assert.equal((await db.select().from(orders).where(eq(orders.id, pending.id)))[0].status, "pending");
assert.equal(sent.length, sentBeforeBank, "no se envían emails si no hay pago");
// Operación desconocida (firmada): se ignora sin error
assert.equal((await handleNotification(d, redsys, bankNotification({ Ds_Order: "000099999999" }), issuer)).status, 200);

// Pago correcto
assert.equal((await handleNotification(d, redsys, bank(), issuer)).status, 200);
const [done] = await db.select().from(orders).where(eq(orders.id, pending.id));
assert.equal(done.status, "paid");
assert.equal(done.paymentRef, "654321");
assert.equal(done.needsReview, false);
assert.equal(await stockOf(), stockBefore! - 2, "el pago descuenta el stock");
assert.ok(done.emailsSentAt, "emails enviados");
assert.match(sent[sentBeforeBank].subject, /^Confirmació de la teva comanda/, "email en catalán");

// El banco repite la notificación: no se descuenta ni se envía dos veces
const sentAfterPay = sent.length;
assert.equal((await handleNotification(d, redsys, bank(), issuer)).status, 200);
assert.equal(await stockOf(), stockBefore! - 2);
assert.equal(sent.length, sentAfterPay);

// Importe cobrado distinto del esperado: se cobra pero queda a revisión
const created2 = await createCheckout(d, redsys, { ...cartBody, lang: "es", items: [{ slug: PICUAL, qty: 1 }] }, SITE);
const asked2 = JSON.parse(Buffer.from((created2.body as { redsys: ReturnType<typeof buildPaymentForm> }).redsys.fields.Ds_MerchantParameters, "base64").toString());
assert.equal((await handleNotification(d, redsys, bankNotification({ Ds_Order: asked2.DS_MERCHANT_ORDER, Ds_Amount: "100" }), issuer)).status, 200);
assert.equal((await db.select().from(orders).where(eq(orders.number, orderNumberFromRef(asked2.DS_MERCHANT_ORDER)!)))[0].needsReview, true);

// Si falla el envío de emails, responde 500 (el banco puede reintentar) y el pago ya está registrado
const created3 = await createCheckout(d, redsys, { ...cartBody, items: [{ slug: PICUAL, qty: 1 }] }, SITE);
const asked3 = JSON.parse(Buffer.from((created3.body as { redsys: ReturnType<typeof buildPaymentForm> }).redsys.fields.Ds_MerchantParameters, "base64").toString());
const notif3 = bankNotification({ Ds_Order: asked3.DS_MERCHANT_ORDER, Ds_Amount: asked3.DS_MERCHANT_AMOUNT });
failNext = true;
assert.equal((await handleNotification(d, redsys, notif3, issuer)).status, 500);
failNext = false;
assert.equal((await db.select().from(orders).where(eq(orders.number, orderNumberFromRef(asked3.DS_MERCHANT_ORDER)!)))[0].status, "paid");
assert.equal((await handleNotification(d, redsys, notif3, issuer)).status, 200, "el reintento completa el envío");
assert.ok((await db.select().from(orders).where(eq(orders.number, orderNumberFromRef(asked3.DS_MERCHANT_ORDER)!)))[0].emailsSentAt);
console.log("✓ flujo completo: carrito -> pedido -> banco -> notificación -> pagado, emails y reintentos");

// --- Envia: direcciones, petición y respuesta del API (con fetch simulado) ---
assert.equal(provinceCode("28001"), "M");
assert.equal(provinceCode("08014"), "B");
assert.equal(provinceCode("17001"), "GI");
assert.equal(provinceCode("99999"), null);
assert.equal(provinceCode("2800"), null);
assert.deepEqual(splitStreet("Calle Mayor 12, 3º B"), { street: "Calle Mayor, 3º B", number: "12" });
assert.deepEqual(splitStreet("Carrer de Mallorca, 45", "Puerta 2"), { street: "Carrer de Mallorca, Puerta 2", number: "45" });
assert.deepEqual(splitStreet("Urbanización Los Pinos"), { street: "Urbanización Los Pinos", number: "S/N" });
assert.deepEqual(splitStreet("Pere Caimó", "55"), { street: "Pere Caimó", number: "55" }, "el número escrito en el segundo campo");
assert.deepEqual(splitStreet("Pere Caimó", "55, 2º B"), { street: "Pere Caimó, 2º B", number: "55" });
assert.deepEqual(splitStreet("Urbanización Los Pinos", "3º B"), { street: "Urbanización Los Pinos, 3º B", number: "S/N" }, "un piso no es un número de calle");
assert.deepEqual(splitStreet("Calle Mayor 12", "3º B"), { street: "Calle Mayor, 3º B", number: "12" });
assert.equal(normalizePhone("600 11 22 33"), "+34600112233");
assert.equal(normalizePhone("+34 600 112 233"), "+34600112233");

const enviaCfg = buildEnviaConfig({ token: "t0k3n", env: "test", carrier: "seur", service: "estandar" });
const enviaInput = {
  origin: originAddress({ name: "Aspasia", phone: "972000000", street: "Camino", number: "1", city: "Sant Feliu", postalCode: "17220" }),
  destination: destinationAddress({ name: "Ana Pérez", phone: "600112233", line1: "Calle Mayor 12, 3º B", city: "Madrid", postalCode: "28013" }),
  weightGrams: 2150,
  declaredValueCents: 2380,
};
const enviaReq = buildShipmentRequest(enviaInput, enviaCfg);
assert.equal(enviaReq.origin.state, "GI");
assert.equal(enviaReq.destination.state, "M");
assert.equal(enviaReq.destination.number, "12");
assert.equal(enviaReq.packages[0].weight, 2.2, "el peso se redondea hacia arriba a 100 g");
assert.equal(enviaReq.packages[0].declaredValue, 23.8);
assert.deepEqual(enviaReq.shipment, { type: 1, carrier: "seur", service: "estandar" });

const realFetch = globalThis.fetch;
let enviaCalls: { url: string; auth: string | null; body: unknown }[] = [];
const fakeFetch = (payload: unknown, status = 200) =>
  (async (url: string | URL | Request, init?: RequestInit) => {
    enviaCalls.push({ url: String(url), auth: new Headers(init?.headers).get("authorization"), body: init?.body ? JSON.parse(String(init.body)) : null });
    return new Response(typeof payload === "string" ? payload : JSON.stringify(payload), { status });
  }) as typeof fetch;
try {
  globalThis.fetch = fakeFetch({ meta: "generate", data: [{ carrier: "seur", service: "estandar", trackingNumber: "ES123", label: "https://etiquetas/x.pdf", trackUrl: "https://seguir/ES123", totalPrice: 4.1, currency: "EUR" }] });
  const label = await generateLabel(enviaCfg, enviaInput);
  assert.equal(label.trackingNumber, "ES123");
  assert.equal(label.labelUrl, "https://etiquetas/x.pdf");
  assert.equal(enviaCalls[0].url, "https://api-test.envia.com/ship/generate/");
  assert.equal(enviaCalls[0].auth, "Bearer t0k3n");

  // Envia responde 200 con meta "error" en los fallos: tiene que lanzar.
  globalThis.fetch = fakeFetch({ meta: "error", error: { code: 1101, message: "carrier no válido" } });
  await assert.rejects(generateLabel(enviaCfg, enviaInput), (e: unknown) => e instanceof EnviaError && e.code === 1101);
  // 401: texto plano, no JSON.
  globalThis.fetch = fakeFetch("Authentication error.", 401);
  await assert.rejects(generateLabel(enviaCfg, enviaInput), /ENVIA_API_KEY/);
  // Respuesta sin seguimiento: no se da por buena.
  globalThis.fetch = fakeFetch({ meta: "generate", data: [{ carrier: "seur" }] });
  await assert.rejects(generateLabel(enviaCfg, enviaInput), /seguimiento/);
} finally {
  globalThis.fetch = realFetch;
  enviaCalls = [];
}

// markShipped guarda la etiqueta y conserva la fecha de envío al corregir.
const shipOrderId = (await db.select().from(orders).where(eq(orders.number, orderNumberFromRef(asked3.DS_MERCHANT_ORDER)!)))[0].id;
const shippedRow = await markShipped(d, shipOrderId, { carrier: "SEUR", trackingNumber: "ES123", labelUrl: "https://etiquetas/x.pdf" });
assert.equal(shippedRow?.labelUrl, "https://etiquetas/x.pdf");
const reshipped = await markShipped(d, shipOrderId, { carrier: "SEUR", trackingNumber: "ES124" });
assert.equal(reshipped?.labelUrl, "https://etiquetas/x.pdf", "corregir el seguimiento no borra la etiqueta");
assert.equal(reshipped?.shippedAt?.getTime(), shippedRow?.shippedAt?.getTime());
console.log("✓ envia: direcciones, petición, errores del API y guardado de la etiqueta");

// --- Recogida: reglas de fecha, petición, respuesta y reserva en base de datos ---
{
  // Miércoles 2026-05-13 a las 10:00 en Madrid.
  const wed = new Date("2026-05-13T08:00:00Z");
  assert.equal(nextPickupDay(wed), "2026-05-14", "de miércoles a jueves");
  assert.equal(nextPickupDay(new Date("2026-05-15T08:00:00Z")), "2026-05-18", "el viernes salta al lunes");
  assert.equal(nextPickupDay(new Date("2026-05-16T08:00:00Z")), "2026-05-18", "el sábado salta al lunes");
  assert.equal(pickupDateError("2026-05-14", wed), null);
  assert.match(pickupDateError("2026-05-13", wed) ?? "", /siguiente día laborable/, "el mismo día no");
  assert.match(pickupDateError("2026-05-16", wed) ?? "", /lunes a viernes/, "sábado no");
  assert.match(pickupDateError("2026-06-30", wed) ?? "", /14 días/);
  assert.ok(pickupDateError("2026-02-30", wed), "fecha imposible");
  assert.ok(pickupDateError("mañana", wed));
  assert.equal(parsePickupWindow("9-18")?.to, 18);
  assert.equal(parsePickupWindow("3-4"), null);

  const cexCfg = buildEnviaConfig({ token: "t0k3n", env: "test", carrier: "correosExpress", service: "paq_ecommerce" });
  const pickupReq = buildPickupRequest(
    { origin: enviaInput.origin, date: "2026-05-14", timeFrom: 9, timeTo: 18, totalWeightGrams: 2150, trackingNumbers: ["A1", "B2"], instructions: "Llamar" },
    cexCfg,
  );
  assert.equal(pickupReq.shipment.carrier, "correosExpress");
  assert.equal(pickupReq.shipment.pickup.totalPackages, 2);
  assert.equal(pickupReq.shipment.pickup.totalWeight, 2.2);
  assert.deepEqual(pickupReq.shipment.pickup.trackingNumbers, ["A1", "B2"]);
  assert.equal(pickupReq.origin.state, "GI");

  assert.equal(parsePickupResponse({ meta: "pickup", data: [{ pickupNumber: "PRP-1", pickupFee: 0 }] })?.confirmation, "PRP-1");
  assert.equal(parsePickupResponse({ meta: "pickup", data: { confirmation: "PKP-9", date: "2026-05-14" } })?.confirmation, "PKP-9");
  assert.equal(parsePickupResponse({ meta: "pickup", data: [] }), null);
  assert.equal(parsePickupResponse({ meta: "pickup" }), null);

  // Base de datos: el pedido enviado con etiqueta (SEUR) es candidato; reservar, soltar y confirmar.
  assert.equal((await listPickupCandidates(d)).filter((c) => c.order.id === shipOrderId).length, 1);
  assert.equal((await claimPickup(d, [shipOrderId])).length, 1);
  assert.equal((await claimPickup(d, [shipOrderId])).length, 0, "un segundo clic no lo reserva otra vez");
  assert.equal((await listPickupCandidates(d)).filter((c) => c.order.id === shipOrderId).length, 0);
  await releasePickup(d, [shipOrderId]);
  assert.equal((await listPickupCandidates(d)).filter((c) => c.order.id === shipOrderId).length, 1, "soltado: vuelve a estar pendiente");

  // requestPickup completo, con Envia simulado. El transportista del pedido (SEUR) = el configurado.
  const saved = { k: process.env.ENVIA_API_KEY, c: process.env.ENVIA_CARRIER, s: process.env.ENVIA_SERVICE, e: process.env.ENVIA_ENV };
  process.env.ENVIA_API_KEY = "t0k3n";
  process.env.ENVIA_CARRIER = "seur";
  process.env.ENVIA_SERVICE = "estandar";
  process.env.ENVIA_ENV = "test";
  try {
    globalThis.fetch = fakeFetch({ meta: "error", error: { code: 1131, message: "sin paquetes" } });
    const failed = await requestPickup(d, { date: "2026-05-14", timeFrom: 9, timeTo: 18 });
    assert.equal(failed.ok, false);
    assert.equal((await listPickupCandidates(d)).filter((c) => c.order.id === shipOrderId).length, 1, "si Envia la rechaza, el pedido sigue pendiente");

    globalThis.fetch = fakeFetch("no es json", 502);
    const unsure = await requestPickup(d, { date: "2026-05-14", timeFrom: 9, timeTo: 18 });
    assert.equal(unsure.ok === false && unsure.uncertain, true);
    assert.equal((await listPickupCandidates(d)).filter((c) => c.order.id === shipOrderId).length, 0, "respuesta dudosa: queda bloqueado");
    assert.equal((await listRequestedPickups(d, "2026-05-01")).filter((o) => o.id === shipOrderId).length, 1);
    await releasePickup(d, [shipOrderId]);

    enviaCalls = [];
    globalThis.fetch = fakeFetch({ meta: "pickup", data: [{ carrier: "seur", pickupNumber: "PRP-77", pickupFee: 0 }] });
    const ok = await requestPickup(d, { date: "2026-05-14", timeFrom: 9, timeTo: 14, instructions: "Llamar al llegar" });
    assert.equal(ok.ok, true);
    if (ok.ok) {
      assert.equal(ok.confirmation, "PRP-77");
      assert.equal(ok.saved, true);
    }
    assert.equal(enviaCalls[0].url, "https://api-test.envia.com/ship/pickup/");
    const sent = enviaCalls[0].body as ReturnType<typeof buildPickupRequest>;
    assert.deepEqual(sent.shipment.pickup.trackingNumbers, ["ES124"]);
    assert.equal(sent.shipment.pickup.timeTo, 14);
    const after = (await adminOrders.getOrderDetail(d, shipOrderId))!.order;
    assert.equal(after.pickupConfirmation, "PRP-77");
    assert.equal(after.pickupDate, "2026-05-14");
    assert.equal((await listPickupCandidates(d)).filter((c) => c.order.id === shipOrderId).length, 0, "con recogida pedida ya no es candidato");
    const none = await requestPickup(d, { date: "2026-05-14", timeFrom: 9, timeTo: 14 });
    assert.equal(none.ok, false, "sin paquetes pendientes no se llama a Envia");
    assert.equal(enviaCalls.length, 1);
    assert.equal(await confirmPickup(d, [shipOrderId], { confirmation: "X", date: "2026-05-14" }), 0, "solo se confirma lo reservado");
  } finally {
    globalThis.fetch = realFetch;
    enviaCalls = [];
    for (const [key, value] of [["ENVIA_API_KEY", saved.k], ["ENVIA_CARRIER", saved.c], ["ENVIA_SERVICE", saved.s], ["ENVIA_ENV", saved.e]] as const) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
  console.log("✓ recogida: fechas, petición a Envia, reserva sin duplicados y errores");
}

// Lógica de envío compartida (panel y `npm run pedidos`): peso, valor declarado, destino y aviso al cliente.
{
  const full = (await adminOrders.getOrderDetail(d, shipOrderId))!;
  const input = shipmentInputForOrder(full.order, full.items);
  const expectedGrams = full.items.reduce((sum, i) => sum + (products.find((p) => p.slug === i.productSlug)?.weightGrams ?? 0) * i.quantity, 0);
  assert.equal(input.weightGrams, parcelWeightGrams(expectedGrams), "peso = productos por unidades + caja");
  assert.ok(input.weightGrams > 0);
  assert.equal(input.declaredValueCents, full.order.subtotalCents, "el valor declarado es el de la mercancía, sin envío");
  assert.equal(input.origin.postalCode, "17220", "el origen es la finca");
  assert.equal(input.destination.country, "ES");
  const mails: { subject: string; text: string; key: string | null }[] = [];
  const prevFetch = globalThis.fetch;
  globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body));
    mails.push({ subject: body.subject, text: body.text, key: new Headers(init?.headers).get("idempotency-key") });
    return new Response(JSON.stringify({ id: "email_ship" }), { status: 200 });
  }) as typeof fetch;
  try {
    assert.equal(await notifyShipped(d, shipOrderId, "CORREOSEXPRESS", "TRK-1"), true);
    assert.equal(await notifyShipped(d, shipOrderId, "CORREOSEXPRESS", "TRK-2"), true);
  } finally {
    globalThis.fetch = prevFetch;
  }
  assert.equal(mails.length, 2);
  assert.ok(mails[0].text.includes("TRK-1"), "el email de envío lleva el número de seguimiento");
  assert.notEqual(mails[0].key, mails[1].key, "corregir el seguimiento reenvía con otra clave de idempotencia");
  assert.equal(await notifyShipped(d, "00000000-0000-4000-8000-000000000000", "X", "Y"), true, "pedido inexistente: no hay a quién avisar");
  console.log("✓ envío: peso, valor declarado, origen y aviso al cliente");
}

// Textos de stock de la tienda: en stock, pocas unidades, agotado y sin datos.
for (const dict of [es, ca]) {
  const t = dict.common;
  assert.deepEqual(stockDisplay(120, t), { text: t.inStock, tone: "ok", soldOut: false });
  assert.deepEqual(stockDisplay(10, t), { text: t.inStock, tone: "ok", soldOut: false }, "con pocas unidades también solo dice En stock");
  assert.deepEqual(stockDisplay(1, t), { text: t.inStock, tone: "ok", soldOut: false }, "nunca se muestra la cifra");
  assert.deepEqual(stockDisplay(0, t), { text: t.soldOut, tone: "soldOut", soldOut: true });
  assert.equal(stockDisplay(-2, t).soldOut, true, "stock negativo = agotado");
  assert.deepEqual(stockDisplay(undefined, t), { text: null, tone: "ok", soldOut: false }, "sin datos: no bloquea la compra");
}
console.log("✓ tienda: textos de stock (en stock sin cifras, agotado)");

// Mini panel local (src/lib/panel.ts): seguridad del servidor local y acciones sobre pedidos y stock.
{
  const { handlePanel } = await import("@/lib/panel");
  const ctx = { db: d, csrf: "tok", hosts: ["127.0.0.1:4100"] };
  const call = (path: string, init: { method?: string; host?: string; origin?: string; form?: Record<string, string> } = {}) => {
    const headers = new Headers({ host: init.host ?? "127.0.0.1:4100" });
    if (init.origin) headers.set("origin", init.origin);
    return handlePanel(
      new Request(`http://127.0.0.1:4100${path}`, {
        method: init.method ?? (init.form ? "POST" : "GET"),
        headers,
        body: init.form ? new URLSearchParams(init.form) : undefined,
      }),
      ctx,
    );
  };
  const post = (path: string, form: Record<string, string>) => call(path, { form: { t: "tok", ...form } });
  const where = (r: Response) => decodeURIComponent(r.headers.get("location") ?? "");

  const mk = async (name: string) => {
    const oid = await create({ items: [item(1)], subtotalCents: 1190, shippingCents: 495, customer: { ...customer, name } });
    await markOrderPaid(d, oid, paid(1685));
    const row = (await db.select().from(orders).where(eq(orders.id, oid)))[0];
    return { oid, number: row.number };
  };
  const a = await mk("<b>Ana</b> Pérez");
  const b = await mk("Beatriz Gil");

  // Seguridad: host ajeno, método no permitido, POST sin token o desde otro origen.
  assert.equal((await call("/", { host: "evil.example:4100" })).status, 403, "host ajeno (DNS rebinding)");
  assert.equal((await call("/", { method: "PUT" })).status, 405);
  assert.equal((await call(`/pedido/${a.number}/enviado`, { form: { carrier: "GLS", tracking: "X" } })).status, 403, "sin token");
  assert.equal((await call(`/pedido/${a.number}/enviado`, { form: { t: "tok", carrier: "GLS", tracking: "X" }, origin: "http://evil.example" })).status, 403, "otro origen");
  assert.equal((await call("/nada")).status, 404);

  // Listado y detalle: salen los pedidos y los datos del cliente van escapados.
  const home = await (await call("/")).text();
  assert.ok(home.includes(`#${a.number}`) && home.includes(`#${b.number}`));
  assert.ok(!home.includes("<b>Ana"), "el nombre del cliente no se inyecta como HTML");
  assert.ok(home.includes("&lt;b&gt;Ana"));
  const detail = await (await call(`/pedido/${a.number}`)).text();
  assert.ok(detail.includes("Generar etiqueta") || detail.includes("no está configurado"));
  assert.equal((await call("/pedido/99999999")).status, 200, "pedido inexistente: página de aviso");

  // Stock.
  assert.match(where(await post("/stock", { slug: "aove-picual-500ml", quantity: "-3" })), /error=/);
  assert.match(where(await post("/stock", { slug: "no-existe", quantity: "3" })), /error=/);
  assert.match(where(await post("/stock", { slug: "aove-picual-500ml", quantity: "77" })), /ok=/);
  assert.equal((await getStock(d, ["aove-picual-500ml"])).get("aove-picual-500ml"), 77);

  // Sin Envia configurado no se genera etiqueta.
  delete process.env.ENVIA_API_KEY;
  assert.match(where(await post(`/pedido/${a.number}/etiqueta`, {})), /Envia no está configurado/);

  // Marcado manual + aviso por email (Resend simulado).
  const mails: string[] = [];
  const prevFetch = globalThis.fetch;
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    const u = String(url);
    if (u.includes("envia.com")) {
      return new Response(
        JSON.stringify(u.includes("/ship/rate/") ? { meta: "rate", data: [{ totalPrice: 5.2, currency: "EUR" }] } : { meta: "generate", data: [{ carrier: "correosExpress", trackingNumber: "TRK9", label: "https://l/x.pdf" }] }),
        { status: 200 },
      );
    }
    mails.push(String(init?.body));
    return new Response(JSON.stringify({ id: "m" }), { status: 200 });
  }) as typeof fetch;
  try {
    const manual = await post(`/pedido/${a.number}/enviado`, { carrier: "GLS", tracking: "ZZ1", notify: "1" });
    assert.match(where(manual), /ok=Marcado como enviado \(GLS ZZ1\)\. Cliente avisado/);
    const shippedA = (await db.select().from(orders).where(eq(orders.id, a.oid)))[0];
    assert.equal(shippedA.trackingNumber, "ZZ1");
    assert.equal(mails.length, 1);
    assert.match(where(await post(`/pedido/${a.number}/enviado`, { carrier: "", tracking: "ZZ1" })), /error=/);
    assert.match(await (await call("/?filtro=enviados")).text(), new RegExp(`#${a.number}`));

    // Etiqueta de Envia: presupuesto, generación, y no se repite.
    process.env.ENVIA_API_KEY = "k";
    process.env.ENVIA_ENV = "test";
    process.env.ENVIA_CARRIER = "correosExpress";
    process.env.ENVIA_SERVICE = "epaq_24";
    assert.match(where(await post(`/pedido/${b.number}/simular`, {})), /ok=Coste del envío según Envia: 5\.2 EUR/);
    assert.equal((await db.select().from(orders).where(eq(orders.id, b.oid)))[0].trackingNumber, null, "simular no envía");
    assert.match(where(await post(`/pedido/${b.number}/etiqueta`, { notify: "1" })), /ok=Etiqueta generada: CORREOSEXPRESS TRK9/);
    const shippedB = (await db.select().from(orders).where(eq(orders.id, b.oid)))[0];
    assert.equal(shippedB.labelUrl, "https://l/x.pdf");
    assert.equal(mails.length, 2, "se avisó al cliente de la etiqueta");
    assert.match(where(await post(`/pedido/${b.number}/etiqueta`, {})), /ya tiene envío/);

    // Factura en PDF.
    await issueInvoice(d, b.oid, issuer);
    const pdf = await call(`/pedido/${b.number}/factura.pdf`);
    assert.equal(pdf.headers.get("content-type"), "application/pdf");
    assert.equal(Buffer.from(await pdf.arrayBuffer()).subarray(0, 4).toString(), "%PDF");
    assert.match(where(await call(`/pedido/${a.number}/factura.pdf`)), /no tiene factura/);
  } finally {
    globalThis.fetch = prevFetch;
    for (const k of ["ENVIA_API_KEY", "ENVIA_ENV", "ENVIA_CARRIER", "ENVIA_SERVICE"]) delete process.env[k];
  }
  console.log("✓ panel local: seguridad, listados, stock, envío manual, etiqueta de Envia y factura");
}

console.log("\nTodas las comprobaciones pasaron.");
