import type { MetadataRoute } from "next";
import { intlLocale, locales } from "@/lib/i18n/config";
import { listedProducts } from "@/lib/products";
import { getSiteUrl } from "@/lib/seo";

const staticPaths = ["", "/aviso-legal", "/privacidad", "/cookies", "/condiciones", "/desistimiento"];

export default function sitemap(): MetadataRoute.Sitemap {
  const base = getSiteUrl();
  const paths = [...staticPaths, ...listedProducts.map((p) => `/producto/${p.slug}`)];

  return paths.flatMap((path) =>
    locales.map((lang) => ({
      url: `${base}/${lang}${path}`,
      // hreflang: cada URL indica sus versiones en los demás idiomas
      alternates: {
        languages: Object.fromEntries(locales.map((l) => [intlLocale[l], `${base}/${l}${path}`])),
      },
    })),
  );
}
