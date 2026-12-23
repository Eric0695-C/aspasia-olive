import { formatEUR } from "@/lib/money";

export const money = (cents: number) => formatEUR(cents, "es");

const dateFmt = new Intl.DateTimeFormat("es-ES", {
  timeZone: "Europe/Madrid",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const shortFmt = new Intl.DateTimeFormat("es-ES", { timeZone: "Europe/Madrid", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export const formatDateTime = (d: Date | null | undefined) => (d ? dateFmt.format(d) : "—");
export const formatShort = (d: Date | null | undefined) => (d ? shortFmt.format(d) : "—");

export const STATUS_LABEL: Record<string, string> = {
  pending: "Pendiente de pago",
  paid: "Pagado",
  expired: "Caducado",
  failed: "Fallido",
};

/** Estado que se enseña en el panel (lo que importa a quien envía: ¿hay que hacer algo con este pedido?). */
export function orderState(o: { status: string; shippedAt: Date | null }): { label: string; tone: "ok" | "warn" | "bad" | "info" | "neutral" } {
  if (o.shippedAt) return { label: "Enviado", tone: "ok" };
  if (o.status === "paid") return { label: "Por enviar", tone: "warn" };
  if (o.status === "pending") return { label: "Sin pagar", tone: "neutral" };
  if (o.status === "failed") return { label: "Pago fallido", tone: "bad" };
  return { label: STATUS_LABEL[o.status] ?? o.status, tone: "neutral" };
}
