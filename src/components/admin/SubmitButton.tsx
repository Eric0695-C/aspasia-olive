"use client";

import { useFormStatus } from "react-dom";
import type { ReactNode } from "react";
import { btnPrimary, btnSecondary } from "./ui";

/** Botón de envío que se desactiva mientras se procesa (evita dobles clics en acciones que cuestan dinero). */
export function SubmitButton({
  children,
  pendingText = "Guardando…",
  variant = "primary",
  className = "",
  confirm,
}: {
  children: ReactNode;
  pendingText?: string;
  variant?: "primary" | "secondary";
  className?: string;
  /** Pregunta de confirmación del navegador antes de enviar. */
  confirm?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      onClick={confirm ? (e) => { if (!window.confirm(confirm)) e.preventDefault(); } : undefined}
      className={`${variant === "primary" ? btnPrimary : btnSecondary} ${className}`}
    >
      {pending ? pendingText : children}
    </button>
  );
}
