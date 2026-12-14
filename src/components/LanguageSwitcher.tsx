"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LOCALE_COOKIE, locales, type Locale } from "@/lib/i18n/config";

const LABELS: Record<Locale, string> = { es: "Español", ca: "Català" };
// En móvil se muestra el código corto para que quepa en la cabecera.

/** Cambia de idioma manteniendo la misma página y recuerda la elección en una cookie. */
export function LanguageSwitcher({ lang, label }: { lang: Locale; label: string }) {
  const pathname = usePathname() ?? `/${lang}`;
  // /es/producto/x -> ["", "es", "producto", "x"]; se sustituye solo el primer segmento.
  const rest = pathname.split("/").slice(2).join("/");

  return (
    <nav aria-label={label} className="flex items-center gap-2 text-sm">
      {locales.map((l) => (
        <Link
          key={l}
          href={`/${l}${rest ? `/${rest}` : ""}`}
          hrefLang={l}
          lang={l}
          aria-label={LABELS[l]}
          aria-current={l === lang ? "true" : undefined}
          onClick={() => {
            document.cookie = `${LOCALE_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
          }}
          className={l === lang ? "font-semibold underline" : "text-black/60 hover:underline"}
        >
          <span className="md:hidden">{l.toUpperCase()}</span>
          <span className="hidden md:inline">{LABELS[l]}</span>
        </Link>
      ))}
    </nav>
  );
}
