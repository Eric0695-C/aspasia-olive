import { intlLocale, locales, type Locale } from "@/lib/i18n/config";

/**
 * URL pública del sitio. Se toma de NEXT_PUBLIC_SITE_URL, que debe estar definida AL HACER EL BUILD
 * (las páginas se generan entonces). Sin la variable: en producción https://aspasiaolive.com y en
 * desarrollo http://localhost:3000, para no publicar nunca un canonical apuntando a localhost.
 */
export function getSiteUrl(): string {
  const fallback = process.env.NODE_ENV === "production" ? "https://aspasiaolive.com" : "http://localhost:3000";
  return (process.env.NEXT_PUBLIC_SITE_URL ?? fallback).replace(/\/$/, "");
}

/** Metadatos de idioma para una ruta: canonical + hreflang de cada versión + x-default (español). */
export function alternates(lang: Locale, path = "") {
  const languages: Record<string, string> = {};
  for (const l of locales) languages[intlLocale[l]] = `/${l}${path}`;
  languages["x-default"] = `/es${path}`;
  return { canonical: `/${lang}${path}`, languages };
}
