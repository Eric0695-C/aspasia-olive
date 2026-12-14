import type { Metadata } from "next";
import { CartView } from "@/components/CartView";
import { getDictionary } from "@/lib/i18n";
import { requireLang } from "@/lib/i18n/server";
import { localizeProduct, products } from "@/lib/products";
import { alternates } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/carrito">): Promise<Metadata> {
  const lang = await requireLang(params);
  return {
    title: getDictionary(lang).cart.title,
    alternates: alternates(lang, "/carrito"),
    robots: { index: false }, // el carrito no tiene que salir en Google
  };
}

export default async function CartPage({ params }: PageProps<"/[lang]/carrito">) {
  const lang = await requireLang(params);
  const dict = getDictionary(lang);

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold">{dict.cart.title}</h1>
      <CartView lang={lang} t={dict.cart} products={products.map((p) => localizeProduct(p, lang))} />
    </div>
  );
}
