import { getDb } from "@/lib/db";
import type { Database } from "@/lib/db/orders";
import { getRedsysConfig } from "@/lib/redsys";
import { handleNotification } from "@/lib/redsys-notification";

// El banco llama aquí (servidor a servidor) cuando termina una operación. ESTA es la única fuente de
// verdad para saber si un pedido está pagado (no la página de éxito, a la que el cliente puede llegar
// por otros medios). La notificación va firmada: sin firma válida no se hace nada.
export async function POST(request: Request) {
  let config;
  try {
    config = getRedsysConfig();
  } catch (err) {
    console.error("Notificación recibida pero la pasarela no está configurada", err);
    return new Response("Pasarela no configurada", { status: 500 });
  }

  // Redsys envía un formulario (application/x-www-form-urlencoded).
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return new Response("Petición inválida", { status: 400 });
  }
  const field = (name: string) => {
    const v = form.get(name);
    return typeof v === "string" ? v : "";
  };

  const { status, message } = await handleNotification(getDb() as unknown as Database, config, {
    version: field("Ds_SignatureVersion"),
    merchantParameters: field("Ds_MerchantParameters"),
    signature: field("Ds_Signature"),
  });
  return new Response(message ?? null, { status });
}
