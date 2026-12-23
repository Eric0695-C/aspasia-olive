import Link from "next/link";
import type { ReactNode } from "react";
import type { Locale } from "@/lib/i18n";
import { getLegalDoc, type LegalDocKey } from "@/lib/i18n/legal";
import { formatEUR } from "@/lib/money";
import { SHIPPING_BASE_CENTS, SHIPPING_FAR_CENTS, SHIPPING_STEP_CENTS } from "@/lib/shipping";
import { BUSINESS, SITE_NAME } from "@/lib/site";

function variables(lang: Locale): Record<string, string> {
  return {
    legalName: BUSINESS.legalName,
    taxId: BUSINESS.taxId,
    // Variantes para frases con NIF: salen vacías mientras no haya NIF (src/lib/site.ts).
    taxIdParen: BUSINESS.taxId ? ` (NIF ${BUSINESS.taxId})` : "",
    taxIdComma: BUSINESS.taxId ? `, NIF ${BUSINESS.taxId}` : "",
    address: BUSINESS.address,
    email: BUSINESS.email,
    phone: BUSINESS.phone,
    registry: BUSINESS.registry,
    domain: BUSINESS.domain,
    siteName: SITE_NAME,
    shippingBase: formatEUR(SHIPPING_BASE_CENTS, lang),
    shippingFar: formatEUR(SHIPPING_FAR_CENTS, lang),
    shippingStep: formatEUR(SHIPPING_STEP_CENTS, lang),
  };
}

/** Sustituye {{variables}} y convierte **negrita**, `código` y [enlaces](/ruta) en elementos de React. */
function renderInline(text: string, lang: Locale, vars: Record<string, string>): ReactNode[] {
  const filled = text.replace(/\{\{(\w+)\}\}/g, (_, key: string) => vars[key] ?? "");
  return filled.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g).map((part, i) => {
    if (part.startsWith("**")) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("`")) return <code key={i}>{part.slice(1, -1)}</code>;
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (link) {
      return (
        <Link key={i} href={`/${lang}${link[2]}`} className="underline">
          {link[1]}
        </Link>
      );
    }
    return part;
  });
}

export function LegalPage({ lang, doc }: { lang: Locale; doc: LegalDocKey }) {
  const { title, blocks } = getLegalDoc(lang, doc);

  const vars = variables(lang);
  const inline = (text: string) => renderInline(text, lang, vars);

  return (
    <article className="max-w-3xl space-y-3 text-sm leading-relaxed [&_h2]:mt-6 [&_h2]:text-lg [&_h2]:font-semibold [&_li]:mt-1 [&_ul]:list-disc [&_ul]:pl-6">
      <h1 className="text-2xl font-semibold">{title}</h1>
      {blocks.map((block, i) => {
        switch (block.type) {
          case "h2":
            return <h2 key={i}>{block.text}</h2>;
          case "p":
            return <p key={i}>{inline(block.text)}</p>;
          case "ul":
            return (
              <ul key={i}>
                {block.items
                  // Una línea con {{registry}} o {{taxId}} solo se muestra si hay datos registrales (sociedades) o NIF.
                  .filter((item) => (!item.includes("{{registry}}") || vars.registry) && (!item.includes("{{taxId}}") || vars.taxId))
                  .map((item, j) => (
                    <li key={j}>{inline(item)}</li>
                  ))}
              </ul>
            );
          case "form":
            return (
              <div key={i} className="space-y-2 rounded-lg border border-black/10 bg-white p-4">
                {block.lines.map((line, j) => (
                  <p key={j}>{inline(line)}</p>
                ))}
                {block.note && <p className="text-xs text-black/60">{block.note}</p>}
              </div>
            );
        }
      })}
    </article>
  );
}
