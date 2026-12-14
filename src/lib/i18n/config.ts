// Idiomas de la web. Se usan en el servidor, en el navegador y en el proxy: sin dependencias.
export const locales = ["es", "ca"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "es";

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

/** Etiqueta BCP 47 para Intl y para hreflang. */
export const intlLocale: Record<Locale, string> = { es: "es-ES", ca: "ca-ES" };

/** Cookie donde se recuerda el idioma elegido con el selector. */
export const LOCALE_COOKIE = "NEXT_LOCALE";

/**
 * Elige el idioma según la cabecera Accept-Language: gana la primera lengua soportada
 * por orden de preferencia (q). Cualquier otra cosa -> idioma por defecto.
 */
export function pickLocaleFromHeader(header: string | null | undefined): Locale {
  if (!header) return defaultLocale;
  const ranked = header
    .split(",")
    .map((part, index) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      const quality = q ? Number.parseFloat(q.slice(2)) : 1;
      return { tag: tag.toLowerCase(), quality: Number.isNaN(quality) ? 0 : quality, index };
    })
    .filter((l) => l.quality > 0)
    .sort((a, b) => b.quality - a.quality || a.index - b.index);

  for (const { tag } of ranked) {
    const base = tag.split("-")[0];
    if (isLocale(base)) return base;
  }
  return defaultLocale;
}
