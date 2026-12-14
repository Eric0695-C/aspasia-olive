import type { MetadataRoute } from "next";
import { locales } from "@/lib/i18n/config";
import { getSiteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  const base = getSiteUrl();
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // El carrito y el pago no tienen que salir en buscadores.
      disallow: ["/api/", "/admin", ...locales.flatMap((l) => [`/${l}/carrito`, `/${l}/checkout/`])],
    },
    sitemap: `${base}/sitemap.xml`,
  };
}
