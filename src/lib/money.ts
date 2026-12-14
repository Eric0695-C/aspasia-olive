import { intlLocale, type Locale } from "@/lib/i18n/config";

const formatters = new Map<Locale, Intl.NumberFormat>();

/** Formatea céntimos como euros: 1190 -> "11,90 €" (español y catalán usan el mismo formato). */
export function formatEUR(cents: number, lang: Locale = "es"): string {
  let f = formatters.get(lang);
  if (!f) {
    f = new Intl.NumberFormat(intlLocale[lang], { style: "currency", currency: "EUR" });
    formatters.set(lang, f);
  }
  return f.format(cents / 100);
}
