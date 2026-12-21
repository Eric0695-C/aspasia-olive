import { Resend } from "resend";
import type { RenderedEmail } from "./email-templates";
import { BUSINESS } from "./site";

let client: Resend | null = null;

function getResend(): Resend | null {
  if (client) return client;
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  client = new Resend(key);
  return client;
}

/**
 * Envía un email con Resend. LANZA si falla (para que la notificación del banco devuelva 500 y se pueda reintentar).
 * `idempotencyKey` evita duplicados si se reintenta (Resend lo respeta durante 24 h).
 * Sin RESEND_API_KEY: en desarrollo imprime el email en consola; en producción falla.
 */
export async function sendEmail(args: {
  to: string;
  email: RenderedEmail;
  idempotencyKey: string;
  attachments?: { filename: string; content: Uint8Array }[];
}): Promise<void> {
  const resend = getResend();
  if (!resend) {
    if (process.env.NODE_ENV === "production") throw new Error("Falta RESEND_API_KEY");
    const files = args.attachments?.map((a) => `${a.filename} (${a.content.byteLength} bytes)`).join(", ");
    console.log(
      `[email simulado] Para: ${args.to}\nAsunto: ${args.email.subject}\n${args.email.text}` +
        (files ? `\nAdjuntos: ${files}` : ""),
    );
    return;
  }

  const from = process.env.EMAIL_FROM;
  if (!from) throw new Error("Falta EMAIL_FROM en el entorno");

  const { error } = await resend.emails.send(
    {
      from,
      // pedidos@aspasiaolive.com solo envía (no tiene buzón): las respuestas de los clientes van al correo de contacto.
      replyTo: BUSINESS.email,
      to: args.to,
      subject: args.email.subject,
      html: args.email.html,
      text: args.email.text,
      attachments: args.attachments?.map((a) => ({ filename: a.filename, content: Buffer.from(a.content) })),
    },
    { idempotencyKey: args.idempotencyKey },
  );
  if (error) throw new Error(`Resend: ${error.name} - ${error.message}`);
}
