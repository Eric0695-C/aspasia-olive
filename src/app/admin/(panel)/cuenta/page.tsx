import type { Metadata } from "next";
import { Suspense } from "react";
import { Card, CardTitle, Flash, PageHeader } from "@/components/admin/ui";
import { ROLE_LABEL } from "@/lib/admin/auth";
import { requireStaff } from "@/lib/admin/session";
import { PasswordForm } from "./PasswordForm";

export const metadata: Metadata = { title: "Mi cuenta" };

export default function AccountPage() {
  return (
    <Suspense fallback={<p className="text-stone-500">Cargando…</p>}>
      <Account />
    </Suspense>
  );
}

async function Account() {
  const user = await requireStaff({ allowPasswordChange: true });
  return (
    <>
      <PageHeader title="Mi cuenta" subtitle={`${user.displayName} · usuario «${user.username}» · ${ROLE_LABEL[user.role]}`} />
      {user.mustChangePassword && (
        <Flash tone="warn">
          <b>Antes de empezar, elige tu propia contraseña.</b> La que tienes ahora es temporal y solo la conoce quien te dio el acceso.
        </Flash>
      )}
      <Card className="max-w-xl">
        <CardTitle icon="lock">Cambiar contraseña</CardTitle>
        <div className="p-5">
          <PasswordForm forced={user.mustChangePassword} />
        </div>
      </Card>
    </>
  );
}
