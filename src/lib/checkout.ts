import { parseCustomer } from "@/lib/customer";
import { createPendingOrder, failPendingOrder, getStock, type Database, type NewOrderItem } from "@/lib/db/orders";
import { defaultLocale, getDictionary, isLocale } from "@/lib/i18n";
import { getProduct, localizeProduct } from "@/lib/products";
import { buildPaymentForm, type PaymentForm, type RedsysConfig } from "@/lib/redsys";
import { shippingCents } from "@/lib/shipping";

const MAX_QTY = 20;

type RawItem = { slug?: unknown; qty?: unknown };

export type CheckoutResult =
  | { status: 200; body: { redsys: PaymentForm } }
  | { status: number; body: { error: string } };

/**
 * Valida el carrito y los datos del cliente, crea el pedido pendiente y devuelve los datos firmados
 * para enviar al cliente a la página de pago del banco. Los precios salen SIEMPRE del catálogo del
 * servidor, nunca del navegador.
 */
export async function createCheckout(
  db: Database,
  config: RedsysConfig,
  rawBody: unknown,
  siteUrl: string,
): Promise<CheckoutResult> {
  const body = (rawBody && typeof rawBody === "object" ? rawBody : {}) as {
    items?: RawItem[];
    lang?: unknown;
    customer?: unknown;
    accepted?: unknown;
  };

  // Idioma del cliente: determina textos de errores, nombres en el pedido, emails y factura.
  const lang = typeof body.lang === "string" && isLocale(body.lang) ? body.lang : defaultLocale;
  const dict = getDictionary(lang);
  const fail = (status: number, error: string): CheckoutResult => ({ status, body: { error } });

  if (!Array.isArray(body.items) || body.items.length === 0) return fail(400, dict.api.emptyCart);
  if (body.accepted !== true) return fail(400, dict.api.termsRequired);

  // El banco no recoge dirección ni email: los pide la tienda y se validan aquí.
  const parsed = parseCustomer(body.customer, dict.api.customer);
  if (!parsed.ok) return fail(400, parsed.error);

  const orderItems: NewOrderItem[] = [];
  let subtotal = 0;
  let weight = 0;

  for (const raw of body.items) {
    const product = raw && typeof raw.slug === "string" ? getProduct(raw.slug) : undefined;
    const qty = raw?.qty;
    if (!product || !Number.isInteger(qty) || (qty as number) < 1 || (qty as number) > MAX_QTY) {
      return fail(400, dict.api.invalidItem);
    }
    if (orderItems.some((i) => i.slug === product.slug)) return fail(400, dict.api.duplicateItem);

    const q = qty as number;
    const localized = localizeProduct(product, lang);
    subtotal += product.priceCents * q;
    weight += product.weightGrams * q;
    orderItems.push({
      slug: product.slug,
      name: `${localized.name} · ${localized.format}`,
      unitPriceCents: product.priceCents,
      quantity: q,
    });
  }

  // Stock real desde la base de datos.
  const available = await getStock(
    db,
    orderItems.map((i) => i.slug),
  );
  for (const item of orderItems) {
    if (item.quantity > (available.get(item.slug) ?? 0)) return fail(409, dict.api.noStock(item.name));
  }

  const ship = shippingCents(subtotal, weight, parsed.customer.postalCode);
  const order = await createPendingOrder(db, {
    items: orderItems,
    subtotalCents: subtotal,
    shippingCents: ship,
    locale: lang,
    customer: parsed.customer,
  });

  try {
    const form = buildPaymentForm(
      {
        orderNumber: order.number,
        amountCents: subtotal + ship,
        lang,
        description: `Aspasia Olive - Pedido ${order.number}`,
        holderName: parsed.customer.name,
        siteUrl,
      },
      config,
    );
    return { status: 200, body: { redsys: form } };
  } catch (err) {
    console.error("No se pudo preparar el pago", err);
    try {
      await failPendingOrder(db, order.id);
    } catch (dbErr) {
      // Si esto falla, el pedido queda "pending": es inofensivo (nunca se paga ni descuenta stock).
      console.error("No se pudo marcar el pedido como fallido", order.id, dbErr);
    }
    return fail(502, dict.api.paymentFailed);
  }
}
