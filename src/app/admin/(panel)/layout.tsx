import Link from "next/link";
import { logout } from "../actions";

// El menú no lee la sesión (cada página y acción comprueba el acceso por su cuenta).
export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="border-b border-black/10 bg-white">
        <nav className="mx-auto flex max-w-5xl items-center gap-5 px-6 py-3 text-sm">
          <span className="font-semibold text-olive-700">Panel</span>
          <Link href="/admin" className="hover:underline">
            Pedidos
          </Link>
          <Link href="/admin/stock" className="hover:underline">
            Stock
          </Link>
          <span className="flex-1" />
          <Link href="/" className="text-black/60 hover:underline">
            Ver tienda
          </Link>
          <form action={logout}>
            <button type="submit" className="text-black/60 hover:underline">
              Salir
            </button>
          </form>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-5xl px-6 py-8">{children}</main>
    </>
  );
}
