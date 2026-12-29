import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Geist, Geist_Mono, Playfair_Display } from "next/font/google";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { MainNav } from "@/components/MainNav";
import { MiniCart, type MiniCartProduct } from "@/components/MiniCart";
import { getDictionary, locales } from "@/lib/i18n";
import { localizeProduct, products } from "@/lib/products";
import { requireLang } from "@/lib/i18n/server";
import { alternates, getSiteUrl } from "@/lib/seo";
import { BUSINESS, SITE_NAME } from "@/lib/site";
import "../globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Titulares: serif de alto contraste, la más cercana al lettering del logo (que es propio y no tenemos como fuente).
// Si el cliente entrega los archivos de la tipografía de marca, sustituir esta por next/font/local.
const display = Playfair_Display({
  variable: "--font-display-face",
  subsets: ["latin", "latin-ext"],
});

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const lang = await requireLang(params);
  const dict = getDictionary(lang);
  return {
    metadataBase: new URL(getSiteUrl()),
    title: { default: `${SITE_NAME} · ${dict.home.title}`, template: `%s · ${SITE_NAME}` },
    description: dict.meta.description,
    alternates: alternates(lang),
    openGraph: {
      siteName: SITE_NAME,
      locale: lang === "ca" ? "ca_ES" : "es_ES",
      type: "website",
      images: [{ url: "/brand/og.jpg", width: 1200, height: 630, alt: SITE_NAME }],
    },
  };
}

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const lang = await requireLang(params);
  const dict = getDictionary(lang);
  const f = dict.footer;
  const miniProducts: MiniCartProduct[] = products.map((p) => {
    const { slug, name, format, priceCents, weightGrams, images } = localizeProduct(p, lang);
    const img = images[0];
    return { slug, name, format, priceCents, weightGrams, image: img && { src: img.src, width: img.width, height: img.height } };
  });
  // Anclas de la home: funcionan también desde otras páginas (/es/carrito -> /es#aceites).
  const navItems = [
    { href: `/${lang}#aceites`, label: dict.nav.products },
    { href: `/${lang}#historia`, label: dict.nav.story },
    { href: `/${lang}#proceso`, label: dict.nav.process },
    { href: `/${lang}#finca`, label: dict.nav.grove },
    { href: `/${lang}#faq`, label: dict.nav.faq },
  ];

  return (
    <html
      lang={lang}
      className={`${geistSans.variable} ${geistMono.variable} ${display.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <p className="bg-olive-900 px-4 py-2 text-center text-xs tracking-wide text-olive-100">
          {dict.home.announcement}
        </p>
        <header className="sticky top-0 z-40 border-b border-black/10 bg-background/90 backdrop-blur">
          <nav aria-label={dict.nav.main} className="relative mx-auto flex max-w-5xl items-center gap-3 px-6 py-3 sm:gap-6">
            <Link href={`/${lang}`} aria-label={SITE_NAME} className="shrink-0">
              <Image
                src="/brand/wordmark.webp"
                width={1000}
                height={267}
                alt={SITE_NAME}
                preload
                sizes="140px"
                className="h-8 w-auto"
              />
            </Link>
            <div className="ml-auto flex items-center gap-2 sm:gap-4 md:ml-0 md:flex-1 md:justify-between">
              <MainNav
                items={navItems}
                label={dict.nav.main}
                openLabel={dict.nav.openMenu}
                closeLabel={dict.nav.closeMenu}
              />
              <div className="flex items-center gap-4 sm:gap-5 md:ml-auto">
                <LanguageSwitcher lang={lang} label={dict.nav.language} />
                <MiniCart lang={lang} label={dict.nav.cart} t={{ ...dict.miniCart, ...dict.cart }} products={miniProducts} />
              </div>
            </div>
          </nav>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10">{children}</main>
        <footer className="border-t border-black/10 px-6 py-8 text-center text-sm text-black/60">
          <Image
            src="/brand/emblema.webp"
            width={1000}
            height={734}
            alt=""
            aria-hidden
            sizes="96px"
            className="mx-auto mb-4 h-16 w-auto"
          />
          <nav aria-label={f.legalNav} className="mb-2 flex flex-wrap justify-center gap-x-4 gap-y-1">
            <Link href={`/${lang}/aviso-legal`} className="hover:underline">{f.legal}</Link>
            <Link href={`/${lang}/privacidad`} className="hover:underline">{f.privacy}</Link>
            <Link href={`/${lang}/cookies`} className="hover:underline">{f.cookies}</Link>
            <Link href={`/${lang}/condiciones`} className="hover:underline">{f.terms}</Link>
            <Link href={`/${lang}/desistimiento`} className="hover:underline">{f.withdrawal}</Link>
          </nav>
          <p className="mb-2">
            {f.contact}{" "}
            <a href={`mailto:${BUSINESS.email}`} className="underline hover:text-black">
              {BUSINESS.email}
            </a>
          </p>
          {f.shippingNote}
        </footer>
      </body>
    </html>
  );
}
