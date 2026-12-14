import type { Metadata } from "next";
import Link from "next/link";
import { ClearCartOnMount } from "@/components/ClearCartOnMount";
import { getDictionary } from "@/lib/i18n";
import { requireLang } from "@/lib/i18n/server";

export async function generateMetadata({ params }: PageProps<"/[lang]/checkout/exito">): Promise<Metadata> {
  const lang = await requireLang(params);
  return { title: getDictionary(lang).success.title, robots: { index: false } };
}

export default async function SuccessPage({ params }: PageProps<"/[lang]/checkout/exito">) {
  const lang = await requireLang(params);
  const t = getDictionary(lang).success;

  return (
    <div className="max-w-xl space-y-4">
      <ClearCartOnMount />
      <h1 className="text-2xl font-semibold">{t.title}</h1>
      <p className="text-black/70">{t.text}</p>
      <Link href={`/${lang}`} className="underline">
        {t.back}
      </Link>
    </div>
  );
}
