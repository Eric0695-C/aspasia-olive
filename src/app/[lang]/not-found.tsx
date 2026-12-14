import Link from "next/link";
import { lang as getLangParam } from "next/root-params";
import { getDictionary, isLocale } from "@/lib/i18n";

export default async function NotFound() {
  const param = await getLangParam();
  const lang = param && isLocale(param) ? param : "es";
  const t = getDictionary(lang).notFound;

  return (
    <div className="max-w-xl space-y-4">
      <h1 className="text-2xl font-semibold">{t.title}</h1>
      <p className="text-black/70">{t.text}</p>
      <Link href={`/${lang}`} className="underline">
        {t.home}
      </Link>
    </div>
  );
}
