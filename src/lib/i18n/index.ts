import { ca } from "./ca";
import type { Locale } from "./config";
import { es, type Dictionary } from "./es";

export * from "./config";
export type { Dictionary } from "./es";

const dictionaries: Record<Locale, Dictionary> = { es, ca };

export function getDictionary(lang: Locale): Dictionary {
  return dictionaries[lang];
}
