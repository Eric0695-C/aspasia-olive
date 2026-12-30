import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { StockBuy } from "@/components/StockBuy";
import { OliveBottle } from "@/components/OliveBottle";
import { getDictionary, locales } from "@/lib/i18n";
import { requireLang } from "@/lib/i18n/server";
import { formatEUR } from "@/lib/money";
import { getProduct, localizeProduct, products } from "@/lib/products";
import { alternates } from "@/lib/seo";

// Nota: con Cache Components, un slug desconocido muestra la página 404 con
// <meta name="robots" content="noindex"> pero la primera respuesta HTTP puede ser 200
// (comportamiento documentado de streaming). Si hace falta un 404 real, validar en proxy.ts.
export function generateStaticParams() {
  return locales.flatMap((lang) => products.map((p) => ({ lang, slug: p.slug })));
}

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/producto/[slug]">): Promise<Metadata> {
  const lang = await requireLang(params);
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) return {};
  const p = localizeProduct(product, lang);
  return {
    title: `${p.name} ${p.format}`,
    description: p.description,
    alternates: alternates(lang, `/producto/${slug}`),
    robots: product.hidden ? { index: false, follow: false } : undefined,
    openGraph: p.images[0]
      ? { images: [{ url: p.images[0].src, width: p.images[0].width, height: p.images[0].height, alt: p.images[0].alt }] }
      : undefined,
  };
}

export default async function ProductPage({ params }: PageProps<"/[lang]/producto/[slug]">) {
  const lang = await requireLang(params);
  const { slug } = await params;
  const found = getProduct(slug);
  if (!found) notFound();

  const product = localizeProduct(found, lang);
  const dict = getDictionary(lang);

  const [main, ...rest] = product.images;

  return (
    <article className="grid gap-10 md:grid-cols-2">
      <div className="space-y-3">
        {main ? (
          <>
            <Image
              src={main.src}
              width={main.width}
              height={main.height}
              alt={main.alt}
              preload
              sizes="(min-width: 768px) 440px, 100vw"
              className="h-auto w-full rounded-2xl"
            />
            {rest.length > 0 && (
              <div className="grid grid-cols-2 items-start gap-3">
                {rest.map((img) => (
                  <Image
                    key={img.src}
                    src={img.src}
                    width={img.width}
                    height={img.height}
                    alt={img.alt}
                    sizes="(min-width: 768px) 215px, 50vw"
                    className="h-auto w-full rounded-xl"
                  />
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="flex aspect-[4/5] items-end justify-center rounded-2xl bg-olive-50 pb-6">
            <OliveBottle tone={product.variety} label={product.name} className="h-4/5" />
          </div>
        )}
      </div>

      <div className="space-y-4">
        <p className="text-xs uppercase tracking-wide text-black/50">
          {product.variety} · {product.origin}
        </p>
        <h1 className="font-display text-3xl font-semibold">{product.name}</h1>
        <p className="text-black/70">{product.description}</p>
        <dl className="grid grid-cols-2 gap-2 text-sm">
          <dt className="text-black/50">{dict.common.format}</dt>
          <dd>{product.format}</dd>
          <dt className="text-black/50">{dict.common.variety}</dt>
          <dd>{product.variety}</dd>
          <dt className="text-black/50">{dict.common.harvest}</dt>
          <dd>{product.harvest}</dd>
          <dt className="text-black/50">{dict.common.extraction}</dt>
          <dd>{dict.common.firstPress}</dd>
          <dt className="text-black/50">{dict.common.origin}</dt>
          <dd>{product.origin}</dd>
        </dl>
        <p className="text-2xl font-semibold">{formatEUR(product.priceCents, lang)}</p>
        <p className="text-xs text-black/50">{dict.common.vatIncluded}</p>
        <StockBuy slug={product.slug} lang={lang} />
      </div>
    </article>
  );
}
