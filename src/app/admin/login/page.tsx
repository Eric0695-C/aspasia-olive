import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getCurrentStaff } from "@/lib/admin/session";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Acceso" };

export default function LoginPage() {
  return (
    <main className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <Suspense>
        <SkipIfLoggedIn />
      </Suspense>
      <section className="relative hidden overflow-hidden bg-olive-900 lg:block">
        <Image src="/images/olivar-linea-gris.webp" alt="" fill sizes="50vw" className="object-cover object-bottom opacity-[0.16] invert" priority />
        <div className="relative flex h-full flex-col justify-between p-12 text-olive-50">
          <Image src="/brand/wordmark-claro.webp" alt="Aspasia" width={1000} height={267} className="h-12 w-auto self-start" priority />
          <div>
            <p className="font-display text-4xl leading-tight">
              Pedidos, envíos
              <br />y stock, en un solo sitio.
            </p>
            <p className="mt-4 max-w-sm text-olive-100/80">Panel de gestión de Aspasia Olive. Acceso solo para el equipo.</p>
          </div>
          <p className="text-xs text-olive-100/50">Aspasia de Mileto, S.L.</p>
        </div>
      </section>
      <section className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <Image src="/brand/wordmark.webp" alt="Aspasia" width={1000} height={267} className="mb-8 h-10 w-auto lg:hidden" priority />
          <h1 className="font-display text-3xl text-olive-900">Iniciar sesión</h1>
          <p className="mb-8 mt-2 text-stone-600">Entra con el usuario y la contraseña que te dio el propietario.</p>
          <LoginForm />
        </div>
      </section>
    </main>
  );
}

async function SkipIfLoggedIn() {
  if (await getCurrentStaff()) redirect("/admin");
  return null;
}
