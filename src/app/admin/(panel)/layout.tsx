import { Suspense } from "react";
import { AdminNav, type NavItem } from "@/components/admin/AdminNav";
import { ROLE_LABEL } from "@/lib/admin/auth";
import { getCurrentStaff } from "@/lib/admin/session";
import { getDb } from "@/lib/db";
import { getOrderCounts } from "@/lib/db/admin";

// El acceso se comprueba en CADA página y acción (los layouts no se vuelven a ejecutar al navegar): aquí solo se dibuja el menú.
export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen lg:flex">
      <Suspense fallback={<div className="hidden h-screen w-64 shrink-0 bg-olive-900 lg:block" />}>
        <Menu />
      </Suspense>
      <main className="min-w-0 flex-1 px-4 pb-28 pt-6 sm:px-8 lg:px-10 lg:pb-12 lg:pt-10">
        <div className="mx-auto w-full max-w-5xl">{children}</div>
      </main>
    </div>
  );
}

async function Menu() {
  const user = await getCurrentStaff();
  if (!user) return null; // sin sesión (p. ej. pantalla de acceso): las páginas redirigen por su cuenta
  let toShip = 0;
  let toPickup = 0;
  try {
    const counts = await getOrderCounts(getDb());
    toShip = counts.toShip;
    toPickup = counts.toPickup;
  } catch {
    // el menú no debe fallar por no poder contar
  }
  const items: NavItem[] = [
    { href: "/admin", label: "Pedidos", icon: "box", badge: toShip },
    { href: "/admin/recogida", label: "Recogida", icon: "truck", badge: toPickup },
    { href: "/admin/stock", label: "Stock", icon: "stock" },
    ...(user.role === "owner" ? [{ href: "/admin/personas", label: "Personas", icon: "users" as const }] : []),
    { href: "/admin/cuenta", label: "Mi cuenta", icon: "user" },
  ];
  return <AdminNav items={items} userName={user.displayName} roleLabel={ROLE_LABEL[user.role]} />;
}
