import { defaultLocale, getDictionary, isLocale, type Locale } from "@/lib/i18n";
import { formatEUR } from "@/lib/money";
import { SITE_NAME } from "@/lib/site";

// Plantillas puras (sin enviar nada): reciben datos y devuelven asunto, HTML y texto.
// El email al cliente sale en el idioma en que hizo el pedido (order.locale).

export type EmailOrder = {
  number: number;
  locale: string;
  email: string | null;
  name: string | null;
  phone: string | null;
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  needsReview: boolean;
  shipLine1: string | null;
  shipLine2: string | null;
  shipCity: string | null;
  shipState: string | null;
  shipPostalCode: string | null;
  shipCountry: string | null;
};

export type EmailItem = { name: string; unitPriceCents: number; quantity: number };

export type RenderedEmail = { subject: string; html: string; text: string };

/** Idioma del pedido; si es desconocido, español. */
export function orderLocale(order: Pick<EmailOrder, "locale">): Locale {
  return isLocale(order.locale) ? order.locale : defaultLocale;
}

/** Escapa texto del cliente antes de meterlo en HTML. */
export function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function addressLines(o: EmailOrder, countryName: string): string[] {
  return [
    o.name,
    o.shipLine1,
    o.shipLine2,
    [o.shipPostalCode, o.shipCity].filter(Boolean).join(" "),
    o.shipState,
    o.shipCountry === "ES" ? countryName : o.shipCountry,
  ].filter((l): l is string => !!l && l.trim() !== "");
}

/** Email de confirmación para el cliente, en su idioma. */
export function renderOrderConfirmation(
  order: EmailOrder,
  items: EmailItem[],
  invoiceNumber?: string,
): RenderedEmail {
  const lang = orderLocale(order);
  const t = getDictionary(lang).email;
  const money = (cents: number) => formatEUR(cents, lang);

  const greeting = order.name ? t.greetingNamed(order.name) : t.greeting;
  const shipping = order.shippingCents === 0 ? t.free : money(order.shippingCents);
  const address = addressLines(order, t.country);
  const invoiceNote = invoiceNumber ? t.invoiceNote(invoiceNumber) : "";

  const text = [
    greeting,
    "",
    t.received(order.number),
    "",
    t.summary,
    ...items.map((i) => `- ${i.quantity} × ${i.name}: ${money(i.unitPriceCents * i.quantity)}`),
    `${t.shipping}: ${shipping}`,
    `${t.total}: ${money(order.totalCents)}`,
    "",
    `${t.shipTo}:`,
    ...address,
    "",
    ...(invoiceNote ? [invoiceNote, ""] : []),
    t.thanks(SITE_NAME),
  ].join("\n");

  const rows = items
    .map(
      (i) => `<tr>
        <td style="padding:6px 0">${i.quantity} × ${esc(i.name)}</td>
        <td style="padding:6px 0;text-align:right">${money(i.unitPriceCents * i.quantity)}</td>
      </tr>`,
    )
    .join("");

  const html = `<!doctype html>
<html lang="${lang}"><body style="margin:0;padding:24px;background:#fbfaf5;font-family:Arial,Helvetica,sans-serif;color:#1c1c14">
  <table role="presentation" width="100%" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;padding:24px">
    <tr><td>
      <h1 style="margin:0 0 12px;font-size:20px;color:#4d5a1e">${esc(SITE_NAME)}</h1>
      <p>${esc(greeting)}</p>
      <p>${esc(t.received(order.number))}</p>
      <table role="presentation" width="100%" style="border-top:1px solid #e5e5dc;border-bottom:1px solid #e5e5dc;margin:16px 0">
        ${rows}
        <tr><td style="padding:6px 0;color:#666">${esc(t.shipping)}</td><td style="padding:6px 0;text-align:right">${esc(shipping)}</td></tr>
        <tr><td style="padding:8px 0;font-weight:bold">${esc(t.total)}</td><td style="padding:8px 0;text-align:right;font-weight:bold">${money(order.totalCents)}</td></tr>
      </table>
      <p style="margin:0 0 4px;font-weight:bold">${esc(t.shipTo)}</p>
      <p style="margin:0 0 16px;line-height:1.5">${address.map(esc).join("<br>")}</p>
      ${invoiceNote ? `<p>${esc(invoiceNote)}</p>` : ""}
      <p style="color:#666;font-size:13px">${esc(t.thanks(SITE_NAME))}</p>
    </td></tr>
  </table>
</body></html>`;

  return { subject: t.subject(order.number), html, text };
}

/** Email al cliente cuando el pedido sale con el transportista (en el idioma del pedido). */
export function renderShippedEmail(
  order: EmailOrder,
  shipment: { carrier: string; trackingNumber: string },
): RenderedEmail {
  const lang = orderLocale(order);
  const t = getDictionary(lang).email;
  const greeting = order.name ? t.greetingNamed(order.name) : t.greeting;
  const address = addressLines(order, t.country);

  const text = [
    greeting,
    "",
    t.shippedIntro(order.number),
    "",
    `${t.carrier}: ${shipment.carrier}`,
    `${t.tracking}: ${shipment.trackingNumber}`,
    "",
    `${t.shipTo}:`,
    ...address,
    "",
    t.shippedOutro,
    t.thanks(SITE_NAME),
  ].join("\n");

  const html = `<!doctype html>
<html lang="${lang}"><body style="margin:0;padding:24px;background:#fbfaf5;font-family:Arial,Helvetica,sans-serif;color:#1c1c14">
  <table role="presentation" width="100%" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;padding:24px">
    <tr><td>
      <h1 style="margin:0 0 12px;font-size:20px;color:#4d5a1e">${esc(SITE_NAME)}</h1>
      <p>${esc(greeting)}</p>
      <p>${esc(t.shippedIntro(order.number))}</p>
      <p style="margin:16px 0;line-height:1.6">
        <strong>${esc(t.carrier)}:</strong> ${esc(shipment.carrier)}<br>
        <strong>${esc(t.tracking)}:</strong> ${esc(shipment.trackingNumber)}
      </p>
      <p style="margin:0 0 4px;font-weight:bold">${esc(t.shipTo)}</p>
      <p style="margin:0 0 16px;line-height:1.5">${address.map(esc).join("<br>")}</p>
      <p>${esc(t.shippedOutro)}</p>
      <p style="color:#666;font-size:13px">${esc(t.thanks(SITE_NAME))}</p>
    </td></tr>
  </table>
</body></html>`;

  return { subject: t.shippedSubject(order.number), html, text };
}

/** Aviso interno al dueño de la tienda cuando entra un pedido (siempre en español). */
export function renderOwnerNotification(order: EmailOrder, items: EmailItem[]): RenderedEmail {
  const flag = order.needsReview ? " ⚠ REVISAR" : "";
  const customerLang = orderLocale(order) === "ca" ? "catalán" : "español";
  const lines = [
    `Nuevo pedido nº ${order.number}${flag}`,
    order.needsReview
      ? "Atención: sin stock suficiente o el importe cobrado no coincide con el esperado. Revísalo antes de enviar."
      : "",
    "",
    ...items.map((i) => `- ${i.quantity} × ${i.name}`),
    `Total: ${formatEUR(order.totalCents)} (envío ${formatEUR(order.shippingCents)})`,
    "",
    `Cliente: ${order.name ?? "-"} · ${order.email ?? "-"} · ${order.phone ?? "-"} (idioma: ${customerLang})`,
    "Enviar a:",
    ...addressLines(order, "España"),
  ];
  const text = lines.join("\n");
  const html = `<pre style="font-family:Arial,Helvetica,sans-serif;font-size:14px;white-space:pre-wrap">${esc(text)}</pre>`;
  return { subject: `Nuevo pedido nº ${order.number}${flag}`, html, text };
}
