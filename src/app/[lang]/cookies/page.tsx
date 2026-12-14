import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import { getLegalDoc } from "@/lib/i18n/legal";
import { requireLang } from "@/lib/i18n/server";
import { alternates } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/cookies">): Promise<Metadata> {
  const lang = await requireLang(params);
  return { title: getLegalDoc(lang, "cookies").title, alternates: alternates(lang, "/cookies") };
}

export default async function Page({ params }: PageProps<"/[lang]/cookies">) {
  const lang = await requireLang(params);
  return <LegalPage lang={lang} doc="cookies" />;
}
