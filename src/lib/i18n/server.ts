import { notFound } from "next/navigation";
import { isLocale, type Locale } from "./config";

/** Lee y valida el idioma de la ruta. Si no es es/ca, muestra la página 404. */
export async function requireLang(params: Promise<{ lang: string }>): Promise<Locale> {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return lang;
}
