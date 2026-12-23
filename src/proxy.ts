import { NextResponse, type NextRequest } from "next/server";
import { adminEnabled } from "@/lib/admin/enabled";
import { LOCALE_COOKIE, isLocale, locales, pickLocaleFromHeader } from "@/lib/i18n/config";

// 1) Dominios alternativos -> dominio principal (aspasiaolive.es, www.aspasiaolive.com y www.aspasiaolive.es -> aspasiaolive.com), con redirección permanente.
// 2) Rutas sin idioma (/, /carrito...) -> /es/... o /ca/... según la cookie de idioma o el navegador.
// No se ejecuta sobre /api (la notificación del banco no debe redirigirse), _next ni archivos estáticos.

const CANONICAL_HOST = "aspasiaolive.com";
const ALIAS_HOSTS = new Set(["www.aspasiaolive.com", "aspasiaolive.es", "www.aspasiaolive.es"]);

export function proxy(request: NextRequest) {
  const host = (request.headers.get("host") ?? "").split(":")[0].toLowerCase();

  if (ALIAS_HOSTS.has(host)) {
    const url = request.nextUrl.clone();
    url.protocol = "https";
    url.hostname = CANONICAL_HOST;
    url.port = "";
    return NextResponse.redirect(url, 308);
  }

  const { pathname } = request.nextUrl;
  // El panel de administración vive fuera de los idiomas (/admin, solo en español).
  // Está desactivado salvo que ADMIN_PANEL_ENABLED="true": entonces /admin ni siquiera existe (404).
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (!adminEnabled()) return new NextResponse("Not found", { status: 404, headers: { "X-Robots-Tag": "noindex" } });
    const res = NextResponse.next();
    // Datos de clientes: nada de esto debe quedar en cachés ni en buscadores.
    res.headers.set("Cache-Control", "no-store");
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
    return res;
  }

  const hasLocale = locales.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`));
  if (hasLocale) return NextResponse.next();

  const saved = request.cookies.get(LOCALE_COOKIE)?.value;
  const locale = saved && isLocale(saved) ? saved : pickLocaleFromHeader(request.headers.get("accept-language"));

  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  const response = NextResponse.redirect(url, 307); // temporal: depende del navegador de cada visitante
  response.headers.set("Vary", "Accept-Language, Cookie");
  return response;
}

export const config = {
  // Todo excepto /api, _next y archivos con extensión (favicon.ico, robots.txt, sitemap.xml, imágenes...)
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
