import type { Metadata } from "next";
import { Suspense } from "react";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { Badge, Card, CardTitle, Flash, PageHeader } from "@/components/admin/ui";
import { listStaffUsers, recentActivity, ROLE_LABEL } from "@/lib/admin/auth";
import { formatDateTime } from "@/lib/admin/format";
import { requireOwner } from "@/lib/admin/session";
import { getDb } from "@/lib/db";
import { toggleActiveAction } from "../../actions";
import { CreateUserForm, ResetPasswordForm } from "./PeopleForms";

export const metadata: Metadata = { title: "Personas" };

type Props = { searchParams: Promise<{ aviso?: string }> };

export default function PeoplePage(props: Props) {
  return (
    <Suspense fallback={<p className="text-stone-500">Cargando…</p>}>
      <People {...props} />
    </Suspense>
  );
}

async function People({ searchParams }: Props) {
  const me = await requireOwner();
  const db = getDb();
  const [users, activity] = await Promise.all([listStaffUsers(db), recentActivity(db, { limit: 25 })]);
  const { aviso } = await searchParams;

  return (
    <>
      <PageHeader title="Personas" subtitle="Quién puede entrar al panel. Cada persona tiene su usuario y contraseña, y queda registrado lo que hace." />
      {aviso && <Flash tone="bad">{aviso === "no-a-ti-mismo" ? "No puedes desactivar tu propia cuenta." : aviso}</Flash>}

      <Card className="mb-6 overflow-hidden">
        <ul className="divide-y divide-stone-900/8">
          {users.map((u) => (
            <li key={u.id} className="space-y-3 px-5 py-4">
              <div className="flex flex-wrap items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-semibold text-stone-900">
                    {u.displayName}
                    <Badge tone={u.role === "owner" ? "info" : "neutral"}>{ROLE_LABEL[u.role]}</Badge>
                    {!u.active && <Badge tone="bad">Desactivada</Badge>}
                    {u.mustChangePassword && u.active && <Badge tone="warn">Contraseña temporal</Badge>}
                  </p>
                  <p className="text-sm text-stone-500">
                    «{u.username}» · {u.lastLoginAt ? `último acceso ${formatDateTime(u.lastLoginAt)}` : "aún no ha entrado"}
                  </p>
                </div>
                <div className="flex items-start gap-2">
                  <ResetPasswordForm userId={u.id} username={u.username} displayName={u.displayName} />
                  {u.id !== me.id && (
                    <form action={toggleActiveAction}>
                      <input type="hidden" name="userId" value={u.id} />
                      <input type="hidden" name="username" value={u.username} />
                      <input type="hidden" name="active" value={u.active ? "0" : "1"} />
                      <SubmitButton
                        variant="secondary"
                        pendingText="…"
                        className="px-3 py-1.5 text-xs"
                        confirm={u.active ? `¿Desactivar a ${u.displayName}? Dejará de poder entrar al panel.` : undefined}
                      >
                        {u.active ? "Desactivar" : "Activar"}
                      </SubmitButton>
                    </form>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="mb-6">
        <CardTitle icon="users">Añadir a alguien</CardTitle>
        <div className="p-5">
          <CreateUserForm />
        </div>
      </Card>

      <Card>
        <CardTitle>Actividad reciente</CardTitle>
        {activity.length === 0 ? (
          <p className="p-5 text-sm text-stone-500">Todavía no hay actividad registrada.</p>
        ) : (
          <ul className="divide-y divide-stone-900/8 text-sm">
            {activity.map((a) => (
              <li key={a.id} className="flex flex-wrap gap-x-3 px-5 py-2.5">
                <span className="w-36 shrink-0 text-stone-500">{formatDateTime(a.createdAt)}</span>
                <span>
                  <b>{a.username}</b> · {a.action}
                  {a.detail && <span className="text-stone-500"> · {a.detail}</span>}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
