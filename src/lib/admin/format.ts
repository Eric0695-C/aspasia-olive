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

export const formatDateTime = (d: Date | null | undefined) => (d ? dateFmt.format(d) : "—");

export const STATUS_LABEL: Record<string, string> = {
  pending: "Pendiente de pago",
  paid: "Pagado",
  expired: "Caducado",
  failed: "Fallido",
};
