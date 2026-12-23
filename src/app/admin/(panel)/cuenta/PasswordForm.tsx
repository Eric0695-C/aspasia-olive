"use client";

import { useActionState } from "react";
import { changePasswordAction, type FormState } from "@/app/admin/actions";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { Field, Flash, inputClass } from "@/components/admin/ui";

export function PasswordForm({ forced }: { forced: boolean }) {
  const [state, action] = useActionState<FormState, FormData>(changePasswordAction, undefined);
  return (
    <form action={action} className="space-y-4">
      {state?.error && <Flash tone="bad">{state.error}</Flash>}
      {state?.ok && <Flash tone="ok">{state.ok}</Flash>}
      <Field label={forced ? "Contraseña temporal (la que te dieron)" : "Contraseña actual"}>
        <input name="current" type="password" required autoComplete="current-password" className={inputClass} />
      </Field>
      <Field label="Contraseña nueva" hint="Mínimo 10 caracteres. Una frase corta con varias palabras es fácil de recordar y difícil de adivinar.">
        <input name="next" type="password" required minLength={10} autoComplete="new-password" className={inputClass} />
      </Field>
      <Field label="Repite la contraseña nueva">
        <input name="repeat" type="password" required minLength={10} autoComplete="new-password" className={inputClass} />
      </Field>
      <SubmitButton>Guardar contraseña</SubmitButton>
    </form>
  );
}
