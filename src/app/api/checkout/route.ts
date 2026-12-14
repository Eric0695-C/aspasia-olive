import { createCheckout } from "@/lib/checkout";
import { getDb } from "@/lib/db";
import type { Database } from "@/lib/db/orders";
import { defaultLocale, getDictionary } from "@/lib/i18n";
import { getRedsysConfig } from "@/lib/redsys";
import { getSiteUrl } from "@/lib/seo";

// Crea el pedido y devuelve los datos firmados para enviar al cliente a la página de pago del banco.
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: getDictionary(defaultLocale).api.badRequest }, { status: 400 });
  }

  // Configuración del banco: si falta, se avisa antes de crear ningún pedido.
  let config;
  try {
    config = getRedsysConfig();
  } catch (err) {
    console.error("Pasarela de pago sin configurar", err);
    return Response.json({ error: getDictionary(defaultLocale).api.paymentFailed }, { status: 503 });
  }

  const { status, body: reply } = await createCheckout(getDb() as unknown as Database, config, body, getSiteUrl());
  return Response.json(reply, { status });
}
