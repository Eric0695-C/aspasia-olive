"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { onCartAdd, useCart } from "@/lib/cart-store";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/es";
import { formatEUR } from "@/lib/money";
import { FREE_SHIPPING_FROM_CENTS, shippingCents } from "@/lib/shipping";

/** Lo mínimo de cada producto que necesita el minicarrito (así no se envía todo el catálogo al navegador). */
export type MiniCartProduct = {
  slug: string;
  name: string;
  format: string;
  priceCents: number;
  weightGrams: number;
  image?: { src: string; width: number; height: number };
};

const TOAST_MS = 4500;
const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Dónde colocar el desplegable en pantallas anchas: justo debajo del botón, alineado a su derecha. */
function anchorOf(el: HTMLElement | null) {
  const r = el?.getBoundingClientRect();
  return r ? { top: Math.round(r.bottom + 12), right: Math.max(8, Math.round(window.innerWidth - r.right - 12)) } : null;
}

function Thumb({ product, size }: { product: MiniCartProduct; size: number }) {
  if (!product.image) {
    return <span aria-hidden className="shrink-0 rounded-lg bg-olive-100" style={{ width: size, height: size }} />;
  }
  return (
    <Image
      src={product.image.src}
      width={product.image.width}
      height={product.image.height}
      alt=""
      sizes={`${size}px`}
      className="shrink-0 rounded-lg bg-olive-50 object-cover"
      style={{ width: size, height: size }}
    />
  );
}

export function MiniCart({
  lang,
  label,
  t,
  products,
}: {
  lang: Locale;
  label: string;
  t: Dictionary["miniCart"] & { empty: string; subtotal: string; shipping: string; free: string; total: string; removeOne: string; addOne: string };
  products: MiniCartProduct[];
}) {
  const { items, count, add, setQty } = useCart();
  // El cartel y el panel van en <body>: dentro del <header> (que tiene backdrop-blur) un "fixed" se colocaría respecto al header.
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const pathname = usePathname();
  // El panel se cierra solo al cambiar de página: guardamos en cuál se abrió.
  const [openPath, setOpenPath] = useState<string | null>(null);
  const open = openPath === pathname;
  const [toast, setToast] = useState<{ slug: string; key: number } | null>(null);
  // Posición del botón del carrito: en pantallas anchas el panel es un desplegable justo debajo de él.
  const [anchor, setAnchor] = useState<{ top: number; right: number }>({ top: 64, right: 24 });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const openRef = useRef(open);

  useEffect(() => {
    openRef.current = open;
  }, [open]);

  // Con el desplegable abierto, si cambia el tamaño de la ventana hay que recolocarlo bajo el botón.
  useEffect(() => {
    if (!open) return;
    function onResize() {
      const a = anchorOf(triggerRef.current);
      if (a) setAnchor(a);
    }
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [open]);

  // Cartel al añadir un producto (si el panel ya está abierto, la propia lista se actualiza y no hace falta).
  useEffect(
    () =>
      onCartAdd((slug) => {
        if (!openRef.current) setToast({ slug, key: Date.now() });
      }),
    [],
  );

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), TOAST_MS);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Panel abierto: foco dentro, Esc para cerrar, Tab atrapado, sin scroll de fondo y foco de vuelta al botón al cerrar.
  useEffect(() => {
    if (!open) return;
    const trigger = triggerRef.current;
    const panel = panelRef.current;
    const previousOverflow = document.body.style.overflow;
    // Solo en móvil (panel a pantalla completa): en escritorio bloquear el scroll haría saltar la página por la barra.
    if (window.matchMedia("(max-width: 767px)").matches) document.body.style.overflow = "hidden";
    panel?.querySelector<HTMLElement>("[data-autofocus]")?.focus();

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpenPath(null);
        return;
      }
      if (e.key !== "Tab" || !panel) return;
      const focusable = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      trigger?.focus();
    };
  }, [open]);

  const money = (cents: number) => formatEUR(cents, lang);
  const lines = items.flatMap((item) => {
    const product = products.find((p) => p.slug === item.slug);
    return product ? [{ product, qty: item.qty }] : [];
  });
  const subtotal = lines.reduce((n, l) => n + l.product.priceCents * l.qty, 0);
  const weight = lines.reduce((n, l) => n + l.product.weightGrams * l.qty, 0);
  const shipping = shippingCents(subtotal, weight);
  const missingForFree = Math.max(0, FREE_SHIPPING_FROM_CENTS - subtotal);
  const progress = Math.min(100, Math.round((subtotal / FREE_SHIPPING_FROM_CENTS) * 100));
  const toastProduct = toast ? products.find((p) => p.slug === toast.slug) : undefined;

  function measure() {
    const a = anchorOf(triggerRef.current);
    if (a) setAnchor(a);
  }

  function openPanel() {
    measure();
    setToast(null);
    setOpenPath(pathname);
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={openPanel}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={count === 0 ? t.openEmpty : count === 1 ? t.openOne : t.openMany.replace("{n}", String(count))}
        className="inline-flex items-center gap-1.5 text-sm font-medium hover:underline"
      >
        <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 7h12l-1 13H7L6 7Z" />
          <path d="M9 7a3 3 0 0 1 6 0" />
        </svg>
        <span>{label}</span>
        {count > 0 && (
          <span aria-hidden className="inline-flex min-w-5 items-center justify-center rounded-full bg-olive-700 px-1.5 text-xs font-semibold leading-5 text-white">
            {count}
          </span>
        )}
      </button>

      {mounted &&
        createPortal(
          <>
      {/* Cartel "añadido al carrito" */}
      <div aria-live="polite" role="status" className="pointer-events-none fixed inset-x-4 top-16 z-50 flex justify-end sm:top-20">
        {toast && toastProduct && !open && (
          <div
            key={toast.key}
            className="anim-toast pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl border border-black/10 bg-white p-3 shadow-xl ring-1 ring-black/5"
          >
            <Thumb product={toastProduct} size={56} />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-olive-800">
                <svg aria-hidden viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="currentColor">
                  <path fillRule="evenodd" d="M16.7 5.3a1 1 0 0 1 0 1.4l-7.5 7.5a1 1 0 0 1-1.4 0L3.3 9.7a1 1 0 1 1 1.4-1.4l3.8 3.8 6.8-6.8a1 1 0 0 1 1.4 0Z" clipRule="evenodd" />
                </svg>
                {t.added}
              </p>
              <p className="truncate text-sm text-black/70">{toastProduct.name}</p>
              <button type="button" onClick={openPanel} className="mt-0.5 text-sm font-medium text-olive-700 underline underline-offset-2 hover:text-olive-900">
                {t.viewCart}
              </button>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label={t.dismiss}
              className="self-start rounded-full p-1 text-black/50 hover:bg-black/5 hover:text-black"
            >
              <svg aria-hidden viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="m5 5 10 10M15 5 5 15" />
              </svg>
            </button>
          </div>
        )}
      </div>

      {/* Panel lateral del carrito */}
      {open && (
        <div className="fixed inset-0 z-50">
          <button
            type="button"
            tabIndex={-1}
            aria-label={t.close}
            onClick={() => setOpenPath(null)}
            className="anim-fade absolute inset-0 h-full w-full cursor-default bg-black/40 md:bg-black/10"
          />
          <aside
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            style={{ "--cart-top": `${anchor.top}px`, "--cart-right": `${anchor.right}px` } as React.CSSProperties}
            className="anim-drawer absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-background shadow-2xl md:inset-y-auto md:top-[var(--cart-top)] md:right-[var(--cart-right)] md:max-h-[calc(100dvh-var(--cart-top)-1rem)] md:w-[26rem] md:rounded-2xl md:border md:border-black/10 md:ring-1 md:ring-black/5"
          >
            <div className="flex items-center justify-between border-b border-black/10 px-5 py-4">
              <h2 className="font-display text-xl">{label}</h2>
              <button
                type="button"
                data-autofocus
                onClick={() => setOpenPath(null)}
                aria-label={t.close}
                className="rounded-full p-1.5 text-black/60 hover:bg-black/5 hover:text-black"
              >
                <svg aria-hidden viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="m5 5 10 10M15 5 5 15" />
                </svg>
              </button>
            </div>

            {lines.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 px-5 text-center">
                <p className="text-black/70">{t.empty}</p>
                <button
                  type="button"
                  onClick={() => setOpenPath(null)}
                  className="rounded-full border border-olive-700 px-5 py-2.5 text-sm font-medium text-olive-700 hover:bg-olive-50"
                >
                  {t.keepShopping}
                </button>
              </div>
            ) : (
              <>
                <ul className="flex-1 divide-y divide-black/10 overflow-y-auto px-5">
                  {lines.map(({ product, qty }) => (
                    <li key={product.slug} className="flex gap-3 py-4">
                      <Thumb product={product} size={64} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-medium leading-snug">{product.name}</p>
                          <p className="shrink-0 text-sm font-medium">{money(product.priceCents * qty)}</p>
                        </div>
                        <p className="text-xs text-black/60">
                          {product.format} · {money(product.priceCents)}
                        </p>
                        <div className="mt-2 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              aria-label={t.removeOne}
                              onClick={() => setQty(product.slug, qty - 1)}
                              className="h-7 w-7 rounded-full border border-black/20 hover:bg-black/5"
                            >
                              −
                            </button>
                            <span className="w-5 text-center text-sm" aria-live="polite">{qty}</span>
                            <button
                              type="button"
                              aria-label={t.addOne}
                              onClick={() => add(product.slug)}
                              className="h-7 w-7 rounded-full border border-black/20 hover:bg-black/5"
                            >
                              +
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => setQty(product.slug, 0)}
                            className="text-xs text-black/60 underline underline-offset-2 hover:text-black"
                          >
                            {t.remove}
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="space-y-3 border-t border-black/10 px-5 py-4">
                  <div>
                    <p className="text-xs text-black/70">
                      {missingForFree > 0 ? t.freeLeft.replace("{amount}", money(missingForFree)) : t.freeDone}
                    </p>
                    <div aria-hidden className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-black/10">
                      <div className="h-full rounded-full bg-gold-500 transition-[width]" style={{ width: `${progress}%` }} />
                    </div>
                  </div>
                  <dl className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <dt>{t.subtotal}</dt>
                      <dd>{money(subtotal)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt>{t.shipping}</dt>
                      <dd>{shipping === 0 ? t.free : money(shipping)}</dd>
                    </div>
                    <div className="flex justify-between border-t border-black/10 pt-2 text-base font-semibold">
                      <dt>{t.total}</dt>
                      <dd>{money(subtotal + shipping)}</dd>
                    </div>
                  </dl>
                  <Link
                    href={`/${lang}/carrito`}
                    onClick={() => setOpenPath(null)}
                    className="block rounded-full bg-olive-700 px-5 py-3 text-center font-medium text-white transition hover:bg-olive-800"
                  >
                    {t.checkout}
                  </Link>
                  <button
                    type="button"
                    onClick={() => setOpenPath(null)}
                    className="w-full text-center text-sm text-black/70 underline underline-offset-2 hover:text-black"
                  >
                    {t.keepShopping}
                  </button>
                </div>
              </>
            )}
          </aside>
        </div>
      )}
          </>,
          document.body,
        )}
    </>
  );
}
