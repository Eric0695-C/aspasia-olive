"use client";

import { useActionState, useState } from "react";
import { createLabelAction, quoteLabelAction, type QuoteState } from "@/app/admin/actions";
import { btnSecondary, Icon } from "./ui";
import { SubmitButton } from "./SubmitButton";

/** Generar la etiqueta en dos pasos: primero se enseña el coste, y solo al confirmar se cobra. */
export function LabelPanel({ orderId, needsReview }: { orderId: string; needsReview: boolean }) {
  const [quote, quoteAction, quoting] = useActionState<QuoteState, FormData>(quoteLabelAction, undefined);
  const [reviewed, setReviewed] = useState(!needsReview);
  const force = reviewed && needsReview ? "1" : "";

  return (
    <div className="space-y-4">
      {needsReview && (
        <label className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-sm text-amber-950">
          <input type="checkbox" checked={reviewed} onChange={(e) => setReviewed(e.target.checked)} className="mt-0.5 h-4 w-4 accent-olive-800" />
          <span>
            <b>Este pedido está marcado para revisar</b> (no había stock suficiente o el importe no coincide). Márcalo cuando lo hayas comprobado para poder enviarlo.
          </span>
        </label>
      )}

      <form action={quoteAction}>
        <input type="hidden" name="orderId" value={orderId} />
        <input type="hidden" name="force" value={force} />
        <button type="submit" disabled={!reviewed || quoting} className={`${btnSecondary} w-full sm:w-auto`}>
          <Icon name="tag" className="h-4 w-4" />
          {quoting ? "Consultando a Envia…" : quote?.price ? "Volver a calcular" : "Calcular el coste de la etiqueta"}
        </button>
      </form>

      {quote?.error && (
        <p role="alert" className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm text-red-900">
          <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
          {quote.error}
        </p>
      )}

      {quote?.price && (
        <form action={createLabelAction} className="rounded-xl border border-olive-600/30 bg-olive-50 p-4">
          <input type="hidden" name="orderId" value={orderId} />
          <input type="hidden" name="force" value={force} />
          <p className="text-sm text-olive-900">
            Coste de la etiqueta: <b className="text-lg">{quote.price}</b>
          </p>
          <p className="mt-1 text-sm text-stone-600">Al confirmar se descuenta del saldo de Envia, se guarda el seguimiento y el cliente recibe un email.</p>
          <SubmitButton pendingText="Generando etiqueta… no cierres esta página" className="mt-3 w-full sm:w-auto">
            <Icon name="truck" className="h-4 w-4" /> Confirmar y generar etiqueta
          </SubmitButton>
        </form>
      )}
    </div>
  );
}
