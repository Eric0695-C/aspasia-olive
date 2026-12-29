"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { BUY_NOW_FLAG, useCart } from "@/lib/cart-store";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/es";
import { formatEUR } from "@/lib/money";
import type { LocalizedProduct } from "@/lib/products";
import { SHIPPING_BASE_CENTS, SHIPPING_FAR_CENTS, shippingCents } from "@/lib/shipping";

type PaymentForm = { url: string; fields: Record<string, string> };

/** Envía al cliente a la página de pago del banco: tiene que ser un POST con los campos firmados. */
function submitToBank({ url, fields }: PaymentForm) {
  const form = document.createElement("form");
  form.method = "POST";
  form.action = url;
  for (const [name, value] of Object.entries(fields)) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = name;
    input.value = value;
    form.appendChild(input);
  }
  document.body.appendChild(form);
  form.submit();
}

const inputClass =
  "mt-1 w-full rounded-lg border border-black/20 bg-white px-3 py-2 text-base focus:border-olive-700 focus:outline-none focus:ring-1 focus:ring-olive-700";

function Field({
  label,
  hint,
  className,
  ...props
}: { label: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={`block text-sm ${className ?? ""}`}>
      <span className="font-medium">{label}</span>
      <input {...props} className={inputClass} />
      {hint && <span className="mt-1 block text-xs text-black/50">{hint}</span>}
    </label>
  );
}

/** Rellena un texto con huecos ({terms}, {privacy}...) por enlaces. */
function withLinks(text: string, links: Record<string, React.ReactNode>) {
  return text.split(/(\{\w+\})/).map((part, i) => {
    const key = /^\{(\w+)\}$/.exec(part)?.[1];
    return key && key in links ? <span key={i}>{links[key]}</span> : part;
  });
}

export function CartView({
  lang,
  t,
  products,
}: {
  lang: Locale;
  t: Dictionary["cart"];
  products: LocalizedProduct[];
}) {
  const { items, setQty } = useCart();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [postalCode, setPostalCode] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const hasLines = items.length > 0;

  // Si llega desde "Comprar ahora": baja hasta los datos de envío y deja el cursor en el primer campo.
  useEffect(() => {
    if (!hasLines) return;
    let flagged = false;
    try {
      flagged = window.sessionStorage.getItem(BUY_NOW_FLAG) === "1";
      window.sessionStorage.removeItem(BUY_NOW_FLAG);
    } catch {
      return;
    }
    if (!flagged) return;
    const form = formRef.current;
    form?.scrollIntoView({ behavior: "smooth", block: "start" });
    form?.querySelector<HTMLInputElement>('input[name="name"]')?.focus({ preventScroll: true });
  }, [hasLines]);

  const lines = items.flatMap((item) => {
    const product = products.find((p) => p.slug === item.slug);
    return product ? [{ product, qty: item.qty }] : [];
  });

  const subtotal = lines.reduce((n, l) => n + l.product.priceCents * l.qty, 0);
  const weight = lines.reduce((n, l) => n + l.product.weightGrams * l.qty, 0);
  // El envío depende del código postal (mismo cálculo que hace el servidor al cobrar).
  const shipping = shippingCents(subtotal, weight, postalCode);
  const money = (cents: number) => formatEUR(cents, lang);
  const f = t.form;

  async function checkout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const value = (name: string) => String(data.get(name) ?? "");
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items,
          lang,
          accepted,
          customer: {
            name: value("name"),
            email: value("email"),
            phone: value("phone"),
            line1: value("line1"),
            line2: value("line2"),
            postalCode: value("postalCode"),
            city: value("city"),
            state: value("state"),
          },
        }),
      });
      const reply: { redsys?: PaymentForm; error?: string } = await res.json();
      if (!res.ok || !reply.redsys) throw new Error(reply.error ?? t.couldNotStart);
      submitToBank(reply.redsys);
    } catch (e) {
      setError(e instanceof Error ? e.message : t.unexpectedError);
      setLoading(false);
    }
  }

  if (lines.length === 0) {
    return (
      <p>
        {t.empty}{" "}
        <Link href={`/${lang}`} className="underline">
          {t.seeProducts}
        </Link>
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <ul className="divide-y divide-black/10">
        {lines.map(({ product, qty }) => (
          <li key={product.slug} className="flex items-center justify-between gap-4 py-4">
            <div>
              <p className="font-medium">{product.name}</p>
              <p className="text-sm text-black/60">
                {product.format} · {money(product.priceCents)}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label={t.removeOne}
                onClick={() => setQty(product.slug, qty - 1)}
                className="h-8 w-8 rounded-full border border-black/20"
              >
                −
              </button>
              <span className="w-6 text-center">{qty}</span>
              <button
                type="button"
                aria-label={t.addOne}
                onClick={() => setQty(product.slug, qty + 1)}
                className="h-8 w-8 rounded-full border border-black/20"
              >
                +
              </button>
              <span className="w-20 text-right">{money(product.priceCents * qty)}</span>
            </div>
          </li>
        ))}
      </ul>

      <dl className="space-y-1 text-sm">
        <div className="flex justify-between">
          <dt>{t.subtotal}</dt>
          <dd>{money(subtotal)}</dd>
        </div>
        <div className="flex justify-between">
          <dt>{t.shipping}</dt>
          <dd>{shipping === 0 ? t.free : /^\d{5}$/.test(postalCode) ? money(shipping) : t.shippingFrom.replace("{price}", money(shipping))}</dd>
        </div>
        <div className="flex justify-between border-t border-black/10 pt-2 text-base font-semibold">
          <dt>{t.total}</dt>
          <dd>{money(subtotal + shipping)}</dd>
        </div>
      </dl>
      {shipping > 0 && (
        <p className="-mt-3 text-xs text-black/50">
          {t.shippingZones.replace("{base}", money(SHIPPING_BASE_CENTS)).replace("{far}", money(SHIPPING_FAR_CENTS))}
        </p>
      )}

      <form ref={formRef} onSubmit={checkout} className="scroll-mt-24 space-y-5">
        <h2 className="text-lg font-semibold">{f.title}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field name="name" label={f.name} autoComplete="name" required maxLength={100} className="sm:col-span-2" />
          <Field name="email" type="email" label={f.email} hint={f.emailHint} autoComplete="email" required maxLength={254} />
          <Field name="phone" type="tel" label={f.phone} hint={f.phoneHint} autoComplete="tel" required maxLength={25} />
          <Field name="line1" label={f.address} hint={f.addressHint} autoComplete="address-line1" required maxLength={120} className="sm:col-span-2" />
          <Field name="line2" label={f.address2} autoComplete="address-line2" maxLength={120} className="sm:col-span-2" />
          <Field
            name="postalCode"
            value={postalCode}
            onChange={(e) => setPostalCode(e.target.value.trim())}
            label={f.postalCode}
            autoComplete="postal-code"
            inputMode="numeric"
            pattern="[0-9]{5}"
            required
            maxLength={5}
          />
          <Field name="city" label={f.city} autoComplete="address-level2" required maxLength={80} />
          <Field name="state" label={f.province} autoComplete="address-level1" required maxLength={80} className="sm:col-span-2" />
        </div>

        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            checked={accepted}
            onChange={(e) => setAccepted(e.target.checked)}
            required
            className="mt-1 h-4 w-4"
          />
          <span>
            {withLinks(f.accept, {
              terms: (
                <Link href={`/${lang}/condiciones`} target="_blank" className="underline">
                  {f.termsLabel}
                </Link>
              ),
              privacy: (
                <Link href={`/${lang}/privacidad`} target="_blank" className="underline">
                  {f.privacyLabel}
                </Link>
              ),
            })}{" "}
            {withLinks(f.withdrawal, {
              link: (
                <Link href={`/${lang}/desistimiento`} target="_blank" className="underline">
                  {f.withdrawalLink}
                </Link>
              ),
            })}
          </span>
        </label>

        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-full bg-olive-700 px-5 py-3 font-medium text-white transition hover:bg-olive-800 disabled:opacity-60"
        >
          {loading ? t.redirecting : t.pay}
        </button>
        <p className="text-center text-xs text-black/50">{t.securePay}</p>
      </form>
    </div>
  );
}
