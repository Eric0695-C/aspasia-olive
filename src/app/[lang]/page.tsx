import Image from "next/image";
import Link from "next/link";
import { AddToCartButton } from "@/components/AddToCartButton";
import { OliveBottle } from "@/components/OliveBottle";
import { getDictionary } from "@/lib/i18n";
import { requireLang } from "@/lib/i18n/server";
import { gallery, media } from "@/lib/media";
import { formatEUR } from "@/lib/money";
import { localizeProduct, products } from "@/lib/products";

/** "500 ml" -> 500, "Bag in box 2 L" -> 2000. Devuelve null si no acaba en ml/L (entonces no se muestra precio por litro). */
function volumeMl(format: string): number | null {
  const m = /(\d+(?:[.,]\d+)?)\s*(ml|l)$/i.exec(format.trim());
  if (!m) return null;
  const n = Number(m[1].replace(",", "."));
  return m[2].toLowerCase() === "l" ? n * 1000 : n;
}

// Iconos de las garantías, en el mismo orden que home.trust del diccionario: envío, desistimiento, pago seguro.
const TRUST_ICONS = [
  // camión
  <>
    <path d="M3 6.5h10v9H3z" />
    <path d="M13 9.5h4l3 3v3h-7z" />
    <circle cx="7" cy="17" r="1.8" />
    <circle cx="16.5" cy="17" r="1.8" />
  </>,
  // flecha de devolución
  <>
    <path d="M9 14 4 9l5-5" />
    <path d="M4 9h10a6 6 0 0 1 0 12h-3" />
  </>,
  // candado
  <>
    <rect x="5" y="11" width="14" height="9" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    <path d="M12 15v2" />
  </>,
];

export default async function Home({ params }: PageProps<"/[lang]">) {
  const lang = await requireLang(params);
  const dict = getDictionary(lang);
  const h = dict.home;
  const list = products.map((p) => localizeProduct(p, lang));
  // La tarjeta usa la foto principal; el hero la segunda (si existe) para no repetir.
  const heroSource = list.find((p) => p.images.length > 0)?.images;
  const heroImage = heroSource?.[1] ?? heroSource?.[0];
  const bottlePhoto = heroSource?.[3] ?? heroSource?.[0];

  return (
    <div className="-my-10">
      {/* Hero */}
      <section className="full-bleed relative isolate overflow-hidden bg-olive-900 py-20 text-olive-50 sm:py-28">
        {/* Textura: hojas de olivo de la finca, bajo un degradado verde que protege el texto */}
        <Image
          src={media.hero.src}
          width={media.hero.width}
          height={media.hero.height}
          alt=""
          aria-hidden
          sizes="100vw"
          loading="eager"
          className="absolute inset-0 -z-20 h-full w-full object-cover object-[70%_40%]"
        />
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-linear-to-b from-olive-900/90 to-olive-900/80 sm:bg-linear-to-r sm:from-olive-900 sm:via-olive-900/85 sm:to-olive-900/30"
        />
        <div
          aria-hidden
          className="absolute inset-x-0 bottom-0 -z-10 h-32 bg-linear-to-t from-olive-900/80 to-transparent"
        />
        <div className="grid items-center gap-14 sm:grid-cols-[1.2fr_1fr]">
          <div>
            <Image
              src="/brand/emblema.webp"
              width={1000}
              height={734}
              alt=""
              aria-hidden
              sizes="120px"
              className="mb-6 h-20 w-auto drop-shadow-[0_4px_18px_rgba(0,0,0,0.4)]"
            />
            <p className="flex items-center gap-3 text-xs font-medium uppercase tracking-[0.2em] text-gold-400">
              <span aria-hidden className="h-px w-8 bg-gold-400/70" />
              {h.eyebrow}
            </p>
            <h1 className="mt-4 font-display text-4xl leading-tight sm:text-6xl">{h.title}</h1>
            <p className="mt-5 max-w-md text-lg text-olive-100/85">{h.subtitle}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="#aceites"
                className="rounded-full bg-gold-400 px-6 py-3 text-sm font-semibold text-olive-900 shadow-lg shadow-black/20 transition hover:bg-gold-500"
              >
                {h.cta}
              </a>
              <a
                href="#historia"
                className="rounded-full border border-olive-100/30 bg-olive-900/30 px-6 py-3 text-sm font-medium backdrop-blur-sm transition hover:bg-olive-100/10"
              >
                {h.ctaSecondary}
              </a>
            </div>
          </div>
          {heroImage ? (
            <div className="relative mx-auto w-full max-w-sm">
              {/* Resplandor cálido y marco dorado desplazado: integran la foto con el fondo */}
              <div
                aria-hidden
                className="absolute -inset-10 -z-10 rounded-full bg-gold-400/20 blur-3xl"
              />
              <div
                aria-hidden
                className="absolute inset-0 translate-x-4 translate-y-4 rounded-t-full rounded-b-3xl border border-gold-400/50"
              />
              <Image
                src={media.heroBotella.src}
                width={media.heroBotella.width}
                height={media.heroBotella.height}
                alt={heroImage.alt}
                preload
                sizes="(min-width: 640px) 400px, 90vw"
                className="relative aspect-[4/5] w-full rounded-t-full rounded-b-3xl object-cover object-center shadow-2xl shadow-black/50 ring-1 ring-gold-400/40"
              />
              <div className="absolute -bottom-6 -left-4 flex h-28 w-28 flex-col items-center justify-center rounded-full bg-gold-400 text-center text-olive-900 shadow-xl ring-4 ring-olive-900 sm:-left-8">
                <span className="font-display text-2xl leading-none">{list[0].format}</span>
                <span className="mt-1.5 max-w-[5.5rem] text-[10px] font-semibold uppercase leading-tight tracking-wider">
                  {list[0].harvest}
                </span>
              </div>
            </div>
          ) : (
            <div aria-hidden className="flex items-end justify-center gap-4">
              {list.map((p, i) => (
                <OliveBottle
                  key={p.slug}
                  tone={p.variety}
                  label={p.name}
                  className={i === 0 ? "h-56 sm:h-72" : "h-48 sm:h-60"}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Garantías */}
      <section className="full-bleed border-b border-black/10 bg-olive-50 py-8">
        <ul className="grid gap-5 md:grid-cols-3 md:gap-8">
          {h.trust.map((t, i) => (
            <li key={t.title} className="flex items-start gap-4">
              <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-olive-100 text-olive-700">
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  {TRUST_ICONS[i]}
                </svg>
              </span>
              <div>
                <p className="font-medium text-olive-800">{t.title}</p>
                <p className="mt-1 text-sm text-black/60">{t.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Productos */}
      <section id="aceites" className="scroll-mt-20 py-16">
        <h2 className="font-display text-3xl text-olive-800">{h.productsTitle}</h2>
        <p className="mt-2 max-w-xl text-black/60">{h.productsIntro}</p>

        <ul className="mt-10 grid gap-8 sm:grid-cols-2">
          {list.map((p) => {
            const ml = volumeMl(p.format);
            const photo = p.images[0];
            return (
              <li key={p.slug} className="group flex flex-col overflow-hidden rounded-2xl border border-black/10 bg-white">
                <Link
                  href={`/${lang}/producto/${p.slug}`}
                  aria-label={p.name}
                  className="relative flex h-80 items-end justify-center overflow-hidden bg-olive-50 pb-4 transition group-hover:bg-olive-100"
                >
                  {photo ? (
                    <Image
                      src={photo.src}
                      width={photo.width}
                      height={photo.height}
                      alt={photo.alt}
                      sizes="(min-width: 640px) 50vw, 100vw"
                      className="absolute inset-0 h-full w-full object-cover object-[50%_70%] transition duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <OliveBottle tone={p.variety} label={p.name} className="h-60 transition group-hover:-translate-y-1" />
                  )}
                  <span className="absolute left-4 top-4 rounded-full bg-white px-3 py-1 text-xs font-medium text-olive-800">
                    {p.harvest}
                  </span>
                </Link>
                <div className="flex flex-1 flex-col p-6">
                  <p className="text-xs uppercase tracking-[0.15em] text-black/50">
                    {p.variety} · {p.origin} · {p.format}
                  </p>
                  <Link
                    href={`/${lang}/producto/${p.slug}`}
                    className="mt-2 font-display text-xl leading-snug hover:underline"
                  >
                    {p.name}
                  </Link>
                  <p className="mt-2 text-sm text-black/65">{p.description}</p>
                  <div className="mt-auto flex items-end justify-between gap-4 pt-6">
                    <div>
                      <p className="text-xl font-semibold">{formatEUR(p.priceCents, lang)}</p>
                      <p className="text-xs text-black/50">
                        {dict.common.vatIncluded}
                        {ml ? ` · ${h.perLitre(formatEUR(Math.round((p.priceCents * 1000) / ml), lang))}` : ""}
                      </p>
                    </div>
                    <AddToCartButton slug={p.slug} label={dict.common.addToCart} />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Historia */}
      <section id="historia" className="full-bleed scroll-mt-20 bg-olive-50 py-16">
        <div className="grid items-center gap-10 md:grid-cols-[1.1fr_1fr]">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-olive-600">{h.storyEyebrow}</p>
            <h2 className="mt-3 font-display text-3xl text-olive-800 sm:text-4xl">{h.storyTitle}</h2>
            <p className="mt-5 text-lg text-black/70">{h.storyText}</p>
            <ul className="mt-8 flex flex-wrap gap-3">
              {h.storyPoints.map((pt) => (
                <li key={pt} className="rounded-full border border-olive-700/20 bg-white px-4 py-2 text-sm text-olive-800">
                  {pt}
                </li>
              ))}
            </ul>
          </div>
          <Image
            src={media.rama.src}
            width={media.rama.width}
            height={media.rama.height}
            alt={h.mediaAlt.rama}
            sizes="(min-width: 768px) 440px, 100vw"
            className="aspect-[4/3] w-full rounded-2xl object-cover object-[30%_50%]"
          />
        </div>
      </section>

      {/* Del olivo a la botella */}
      <section id="proceso" className="grid scroll-mt-20 gap-12 py-20 md:grid-cols-[1fr_1.15fr] md:items-start">
        <div className="md:sticky md:top-28">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-olive-600">{h.processEyebrow}</p>
          <h2 className="mt-3 font-display text-3xl text-olive-800 sm:text-4xl">{h.processTitle}</h2>
          {bottlePhoto && (
            <Image
              src={bottlePhoto.src}
              width={bottlePhoto.width}
              height={bottlePhoto.height}
              alt={bottlePhoto.alt}
              sizes="(min-width: 768px) 400px, 100vw"
              className="mt-8 aspect-[4/5] w-full max-w-sm rounded-2xl object-cover object-[60%_65%]"
            />
          )}
        </div>
        <ol>
          {h.processSteps.map((step, i) => (
            <li key={step.title} className="group relative pb-12 pl-16 last:pb-0">
              <span
                aria-hidden
                className="absolute left-[19px] top-12 bottom-2 w-px bg-olive-700/20 group-last:hidden"
              />
              <span className="absolute left-0 top-0 flex h-10 w-10 items-center justify-center rounded-full border border-olive-700/30 bg-background font-display text-lg text-olive-700">
                {i + 1}
              </span>
              <h3 className="font-display text-2xl text-olive-800">{step.title}</h3>
              <p className="mt-2 max-w-md text-black/65">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Banner con cita */}
      <section className="full-bleed relative isolate overflow-hidden py-28 text-center text-white sm:py-36">
        <Image
          src={media.banner.src}
          width={media.banner.width}
          height={media.banner.height}
          alt={h.mediaAlt.banner}
          sizes="100vw"
          className="absolute inset-0 -z-10 h-full w-full object-cover object-[50%_60%]"
        />
        <div aria-hidden className="absolute inset-0 -z-10 bg-olive-900/55" />
        <blockquote className="mx-auto max-w-2xl">
          <p className="font-display text-3xl leading-snug sm:text-5xl">{h.bannerQuote}</p>
        </blockquote>
      </section>

      {/* El año en el olivar */}
      <section className="grid items-center gap-10 py-16 md:grid-cols-[1fr_1.2fr]">
        <Image
          src={media.olivo.src}
          width={media.olivo.width}
          height={media.olivo.height}
          alt={h.mediaAlt.olivo}
          sizes="(min-width: 768px) 380px, 100vw"
          className="aspect-[4/5] w-full rounded-2xl object-cover"
        />
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-olive-600">{h.yearEyebrow}</p>
          <h2 className="mt-3 font-display text-3xl text-olive-800 sm:text-4xl">{h.yearTitle}</h2>
          <p className="mt-3 text-black/65">{h.yearIntro}</p>
          <ul className="mt-8 space-y-5">
            {h.seasons.map((s) => (
              <li key={s.name} className="border-l-2 border-gold-400 pl-5">
                <p className="font-display text-lg text-olive-800">
                  {s.name} <span className="font-sans text-xs uppercase tracking-wider text-black/45">· {s.months}</span>
                </p>
                <p className="mt-1 text-sm text-black/65">{s.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Galería del olivar */}
      <section id="finca" className="scroll-mt-20 pb-20">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-olive-600">{h.galleryEyebrow}</p>
        <h2 className="mt-3 font-display text-3xl text-olive-800 sm:text-4xl">{h.galleryTitle}</h2>
        <p className="mt-3 max-w-xl text-black/65">{h.galleryIntro}</p>
        <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
          {gallery.map((g, i) => (
            <Image
              key={g.key}
              src={g.src}
              width={g.width}
              height={g.height}
              alt={h.galleryAlt[g.key]}
              sizes={i === 0 ? "(min-width: 768px) 520px, 100vw" : "(min-width: 768px) 250px, 50vw"}
              className={
                i === 0
                  ? "col-span-2 aspect-[4/3] h-full w-full rounded-2xl object-cover md:row-span-2 md:aspect-auto"
                  : "aspect-square w-full rounded-2xl object-cover"
              }
            />
          ))}
        </div>
      </section>

      {/* Preguntas frecuentes */}
      <section id="faq" className="full-bleed scroll-mt-20 bg-olive-50 py-16">
        <div className="mx-auto max-w-3xl">
          <h2 className="font-display text-3xl text-olive-800 sm:text-4xl">{h.faqTitle}</h2>
          <div className="mt-8 divide-y divide-olive-700/15 border-y border-olive-700/15">
            {h.faq.map((item) => (
              <details key={item.q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-olive-800 [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <span aria-hidden className="text-xl text-olive-600 transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 max-w-2xl text-sm text-black/70">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
