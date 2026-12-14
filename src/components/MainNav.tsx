"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export type NavItem = { href: string; label: string };

/** Menú principal: en pantallas anchas va en línea; en móvil se despliega con un botón. */
export function MainNav({
  items,
  label,
  openLabel,
  closeLabel,
}: {
  items: NavItem[];
  label: string;
  openLabel: string;
  closeLabel: string;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <ul aria-label={label} className="hidden items-center gap-7 md:flex">
        {items.map((it) => (
          <li key={it.href}>
            <Link href={it.href} className="text-sm font-medium text-black/70 transition hover:text-olive-800">
              {it.label}
            </Link>
          </li>
        ))}
      </ul>

      <button
        type="button"
        aria-expanded={open}
        aria-controls="menu-movil"
        aria-label={open ? closeLabel : openLabel}
        onClick={() => setOpen((o) => !o)}
        className="-mr-2 flex h-10 w-10 items-center justify-center rounded-full hover:bg-black/5 md:hidden"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>

      {open ? (
        <ul
          id="menu-movil"
          aria-label={label}
          className="absolute inset-x-0 top-full border-b border-black/10 bg-background px-6 py-3 shadow-lg md:hidden"
        >
          {items.map((it) => (
            <li key={it.href}>
              <Link
                href={it.href}
                onClick={() => setOpen(false)}
                className="block border-b border-black/5 py-3 text-base font-medium text-olive-800 last:border-0"
              >
                {it.label}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
}
