import { getCurrentStaff } from "@/lib/admin/session";
import { getDb } from "@/lib/db";
import { getOrderDetail } from "@/lib/db/admin";
import { formatInvoiceNumber } from "@/lib/db/invoices";
import { renderInvoicePdf } from "@/lib/invoice-pdf";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Factura en PDF de un pedido. Exige sesión del panel (devuelve 404 si no la hay, para no revelar que existe).
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getCurrentStaff();
  const { id } = await ctx.params;
  if (!user || user.mustChangePassword || !UUID.test(id)) return new Response("Not found", { status: 404 });
  const data = await getOrderDetail(getDb(), id);
  if (!data?.invoice) return new Response("Este pedido no tiene factura", { status: 404 });
  const pdf = await renderInvoicePdf(data.invoice, data.order, data.items);
  const name = `factura-${formatInvoiceNumber(data.invoice.series, data.invoice.number)}.pdf`;
  return new Response(Buffer.from(pdf), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="${name}"`,
      "cache-control": "private, no-store",
    },
  });
}
