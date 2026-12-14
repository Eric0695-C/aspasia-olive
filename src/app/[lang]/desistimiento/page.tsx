import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import { getLegalDoc } from "@/lib/i18n/legal";
import { requireLang } from "@/lib/i18n/server";
import { alternates } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/desistimiento">): Promise<Metadata> {
  const lang = await requireLang(params);
  return { title: getLegalDoc(lang, "desistimiento").title, alternates: alternates(lang, "/desistimiento") };
}

export default async function Page({ params }: PageProps<"/[lang]/desistimiento">) {
  const lang = await requireLang(params);
  return <LegalPage lang={lang} doc="desistimiento" />;
}
