"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/app/admin/actions";
import { Icon } from "./ui";

export type NavItem = { href: string; label: string; icon: "box" | "truck" | "stock" | "users" | "user"; badge?: number };

export function AdminNav({ items, userName, roleLabel }: { items: NavItem[]; userName: string; roleLabel: string }) {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" || pathname.startsWith("/admin/pedidos") : pathname.startsWith(href));
  const initials = userName.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");

  return (
    <>
      {/* Escritorio: barra lateral */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-olive-900 text-olive-50 lg:flex">
        <div className="px-6 pb-5 pt-7">
          <Image src="/brand/wordmark-claro.webp" alt="Aspasia" width={1000} height={267} className="h-9 w-auto" priority />
          <p className="mt-2 text-xs font-medium uppercase tracking-[0.18em] text-gold-400">Panel de gestión</p>
        </div>
        <nav className="flex-1 space-y-1 px-3 py-2" aria-label="Principal">
          {items.map((it) => (
            <Link
              key={it.href}
              href={it.href}
              aria-current={isActive(it.href) ? "page" : undefined}
              className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[15px] font-medium transition ${
                isActive(it.href) ? "bg-white/15 text-white" : "text-olive-100/80 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon name={it.icon} />
              <span className="flex-1">{it.label}</span>
              {!!it.badge && <span className="rounded-full bg-gold-400 px-2 py-0.5 text-xs font-bold text-olive-900">{it.badge}</span>}
            </Link>
          ))}
        </nav>
        <div className="space-y-3 border-t border-white/10 p-4">
          <Link href="/" target="_blank" className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-olive-100/70 hover:text-white">
            <Icon name="store" className="h-4 w-4" /> Ver la tienda
          </Link>
          <div className="flex items-center gap-3 rounded-xl bg-white/10 p-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold-400 text-sm font-bold text-olive-900">{initials}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{userName}</p>
              <p className="text-xs text-olive-100/70">{roleLabel}</p>
            </div>
            <form action={logoutAction}>
              <button type="submit" title="Cerrar sesión" aria-label="Cerrar sesión" className="rounded-lg p-2 text-olive-100/80 transition hover:bg-white/10 hover:text-white">
                <Icon name="logout" className="h-5 w-5" />
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* Móvil: barra superior y pestañas abajo */}
      <header className="sticky top-0 z-30 flex items-center justify-between bg-olive-900 px-4 py-3 text-white lg:hidden">
        <Image src="/brand/wordmark-claro.webp" alt="Aspasia" width={1000} height={267} className="h-7 w-auto" priority />
        <form action={logoutAction}>
          <button type="submit" className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-olive-100 hover:bg-white/10">
            <Icon name="logout" className="h-4 w-4" /> Salir
          </button>
        </form>
      </header>
      <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-stone-900/10 bg-white/95 backdrop-blur lg:hidden" aria-label="Principal">
        {items.map((it) => (
          <Link
            key={it.href}
            href={it.href}
            aria-current={isActive(it.href) ? "page" : undefined}
            className={`relative flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold ${isActive(it.href) ? "text-olive-900" : "text-stone-500"}`}
          >
            <span className="relative">
              <Icon name={it.icon} className="h-6 w-6" />
              {!!it.badge && <span className="absolute -right-2.5 -top-1.5 min-w-4 rounded-full bg-gold-500 px-1 text-center text-[10px] font-bold leading-4 text-white">{it.badge}</span>}
            </span>
            {it.label}
          </Link>
        ))}
      </nav>
    </>
  );
}
