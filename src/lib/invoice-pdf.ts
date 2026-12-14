import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib";
import { formatInvoiceNumber, type Invoice } from "@/lib/db/invoices";
import { getDictionary, intlLocale, type Locale } from "@/lib/i18n";
import { formatEUR } from "@/lib/money";
import { orderLocale, type EmailItem, type EmailOrder } from "@/lib/email-templates";

// Las fuentes estándar de PDF solo cubren Latin-1 y €. Cualquier otro carácter (p. ej. de un
// nombre de cliente) se sustituye por "?" para que la generación nunca falle.
export function pdfSafe(text: string): string {
  return text.replace(/[^\x20-\x7E\xA0-\xFF€]/g, "?");
}

function formatDate(date: Date, lang: Locale): string {
  return new Intl.DateTimeFormat(intlLocale[lang], {
    timeZone: "Europe/Madrid",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

/** Genera el PDF (A4) de la factura simplificada, en el idioma del pedido (español o catalán). */
export async function renderInvoicePdf(
  invoice: Invoice,
  order: EmailOrder,
  items: EmailItem[],
): Promise<Uint8Array> {
  const lang = orderLocale(order);
  const t = getDictionary(lang).invoice;
  const money = (cents: number) => formatEUR(cents, lang);
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595, 842]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const left = 50;
  const right = 545;
  let y = 790;

  const text = (t: string, x: number, size = 10, f: PDFFont = font, color = rgb(0.1, 0.1, 0.08)) =>
    page.drawText(pdfSafe(t), { x, y, size, font: f, color });
  const textRight = (t: string, xRight: number, size = 10, f: PDFFont = font) => {
    const s = pdfSafe(t);
    page.drawText(s, { x: xRight - f.widthOfTextAtSize(s, size), y, size, font: f, color: rgb(0.1, 0.1, 0.08) });
  };
  const line = (yy: number) =>
    page.drawLine({ start: { x: left, y: yy }, end: { x: right, y: yy }, thickness: 0.5, color: rgb(0.75, 0.75, 0.7) });

  // Cabecera
  text(t.title, left, 18, bold);
  y -= 22;
  text(`${t.number} ${formatInvoiceNumber(invoice.series, invoice.number)}`, left, 11, bold);
  textRight(`${t.issueDate}: ${formatDate(invoice.issuedAt, lang)}`, right, 10);
  y -= 30;

  // Emisor y cliente
  text(t.issuer, left, 9, bold);
  text(t.customer, 320, 9, bold);
  y -= 14;
  // Cada columna ocupa un ancho fijo; el texto largo (p. ej. una dirección) se parte en varias líneas.
  const wrap = (value: string, maxWidth: number): string[] => {
    const out: string[] = [];
    let current = "";
    for (const word of pdfSafe(value).split(/\s+/).filter(Boolean)) {
      const candidate = current ? `${current} ${word}` : word;
      if (current && font.widthOfTextAtSize(candidate, 10) > maxWidth) {
        out.push(current);
        current = word;
      } else {
        current = candidate;
      }
    }
    if (current) out.push(current);
    return out;
  };
  const issuerLines = [invoice.issuerName, `NIF: ${invoice.issuerTaxId}`, invoice.issuerAddress].flatMap((l) =>
    wrap(l, 250),
  );
  const customerLines = [
    order.name ?? "",
    order.shipLine1 ?? "",
    order.shipLine2 ?? "",
    [order.shipPostalCode, order.shipCity].filter(Boolean).join(" "),
  ]
    .filter((l) => l.trim() !== "")
    .flatMap((l) => wrap(l, 220));
  const rows = Math.max(issuerLines.length, customerLines.length);
  for (let i = 0; i < rows; i++) {
    if (issuerLines[i]) text(issuerLines[i], left);
    if (customerLines[i]) text(customerLines[i], 320);
    y -= 13;
  }
  y -= 14;

  // Tabla de líneas
  text(t.description, left, 9, bold);
  textRight(t.quantity, 360, 9, bold);
  textRight(t.unitPrice, 450, 9, bold);
  textRight(t.amount, right, 9, bold);
  y -= 6;
  line(y);
  y -= 15;
  for (const i of items) {
    text(i.name, left);
    textRight(String(i.quantity), 360);
    textRight(money(i.unitPriceCents), 450);
    textRight(money(i.unitPriceCents * i.quantity), right);
    y -= 15;
  }
  if (order.shippingCents > 0) {
    text(t.shipping, left);
    textRight("1", 360);
    textRight(money(order.shippingCents), 450);
    textRight(money(order.shippingCents), right);
    y -= 15;
  }
  line(y + 6);
  y -= 14;

  // Totales
  const rate = `${invoice.vatRateBps / 100}`.replace(".", ",");
  textRight(t.taxBase, 450);
  textRight(money(invoice.baseCents), right);
  y -= 14;
  textRight(`${t.vat} (${rate} %)`, 450);
  textRight(money(invoice.taxCents), right);
  y -= 16;
  textRight(t.total, 450, 11, bold);
  textRight(money(invoice.totalCents), right, 11, bold);
  y -= 40;

  text(t.footer, left, 8);

  return pdf.save();
}
