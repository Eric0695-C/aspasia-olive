"use client";

import { useActionState } from "react";
import { createUserAction, resetPasswordAction, type CredentialsState } from "@/app/admin/actions";
import { CopyButton } from "@/components/admin/CopyButton";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { Field, Flash, Icon, inputClass } from "@/components/admin/ui";

/** Credenciales recién generadas: la contraseña temporal solo se ve ahora, una vez. */
function Credentials({ created }: { created: NonNullable<NonNullable<CredentialsState>["created"]> }) {
  const text = `Panel de Aspasia Olive\nUsuario: ${created.username}\nContraseña temporal: ${created.password}\n(Te pedirá elegir una propia al entrar.)`;
  return (
    <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-950">
      <p className="font-semibold">
        Acceso para {created.displayName}. <span className="font-normal">Guárdalo ahora: la contraseña no se vuelve a mostrar.</span>
      </p>
      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
        <dt className="text-emerald-800">Usuario</dt>
        <dd className="font-mono font-semibold">{created.username}</dd>
        <dt className="text-emerald-800">Contraseña temporal</dt>
        <dd className="font-mono text-base font-semibold tracking-wide">{created.password}</dd>
      </dl>
      <div className="mt-2">
        <CopyButton text={text} label="Copiar los datos de acceso" />
      </div>
    </div>
  );
}

export function CreateUserForm() {
  const [state, action] = useActionState<CredentialsState, FormData>(createUserAction, undefined);
  return (
    <form action={action} className="space-y-4">
      {state?.error && <Flash tone="bad">{state.error}</Flash>}
      {state?.created && <Credentials created={state.created} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nombre de la persona">
          <input name="displayName" required maxLength={60} placeholder="Ana López" className={inputClass} />
        </Field>
        <Field label="Usuario" hint="Con el que entrará: letras minúsculas, números, punto o guion.">
          <input name="username" required maxLength={32} autoCapitalize="none" spellCheck={false} placeholder="ana" className={inputClass} />
        </Field>
      </div>
      <Field label="Permisos">
        <select name="role" defaultValue="staff" className={inputClass}>
          <option value="staff">Operador: pedidos, envíos y stock</option>
          <option value="owner">Propietario: además gestiona a las personas</option>
        </select>
      </Field>
      <SubmitButton pendingText="Creando…">
        <Icon name="plus" className="h-4 w-4" /> Crear acceso
      </SubmitButton>
    </form>
  );
}

export function ResetPasswordForm({ userId, username, displayName }: { userId: string; username: string; displayName: string }) {
  const [state, action] = useActionState<CredentialsState, FormData>(resetPasswordAction, undefined);
  return (
    <div>
      <form action={action}>
        <input type="hidden" name="userId" value={userId} />
        <input type="hidden" name="username" value={username} />
        <input type="hidden" name="displayName" value={displayName} />
        <SubmitButton variant="secondary" pendingText="…" className="px-3 py-1.5 text-xs" confirm={`¿Generar una contraseña nueva para ${displayName}? Se cerrará su sesión y la anterior dejará de funcionar.`}>
          Nueva contraseña
        </SubmitButton>
      </form>
      {state?.error && <p className="mt-2 text-xs text-red-700">{state.error}</p>}
      {state?.created && (
        <div className="mt-3">
          <Credentials created={state.created} />
        </div>
      )}
    </div>
  );
}
