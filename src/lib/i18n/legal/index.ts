import type { Locale } from "../config";
import { legalCa } from "./ca";
import { legalEs } from "./es";
import type { LegalDoc, LegalDocKey, LegalSet } from "./types";

export * from "./types";

const sets: Record<Locale, LegalSet> = { es: legalEs, ca: legalCa };

export function getLegalDoc(lang: Locale, key: LegalDocKey): LegalDoc {
  return sets[lang][key];
}
