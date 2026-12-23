import Link from "next/link";
import type { ReactNode } from "react";

// Piezas visuales compartidas por las pantallas del panel (sin estado: se pueden usar desde servidor y cliente).

type IconName =
  | "box" | "truck" | "check" | "alert" | "stock" | "users" | "user" | "logout" | "search" | "plus" | "minus"
  | "download" | "mail" | "phone" | "pin" | "back" | "tag" | "copy" | "lock" | "eye" | "eyeOff" | "external" | "store";

const PATHS: Record<IconName, ReactNode> = {
  box: <><path d="M21 8 12 3 3 8l9 5 9-5Z" /><path d="M3 8v8l9 5 9-5V8" /><path d="M12 13v8" /></>,
  truck: <><path d="M3 6h11v10H3z" /><path d="M14 9h4l3 3v4h-7" /><circle cx="7" cy="17.5" r="1.8" /><circle cx="17" cy="17.5" r="1.8" /></>,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  alert: <><path d="M12 4 2.5 20h19L12 4Z" /><path d="M12 10v4.5" /><path d="M12 17.5v.01" /></>,
  stock: <><path d="M4 7h16v13H4z" /><path d="M2.5 3.5h19V7h-19z" /><path d="M10 11.5h4" /></>,
  users: <><circle cx="9" cy="8" r="3.2" /><path d="M3 19c.5-3.2 3-5 6-5s5.5 1.8 6 5" /><path d="M16 5a3.2 3.2 0 0 1 0 6" /><path d="M18.5 14.3c1.4.7 2.2 2 2.5 4.2" /></>,
  user: <><circle cx="12" cy="8" r="3.6" /><path d="M5 20c.6-3.7 3.4-5.6 7-5.6s6.4 1.9 7 5.6" /></>,
  logout: <><path d="M10 4H5v16h5" /><path d="M15 8l4 4-4 4" /><path d="M19 12H9" /></>,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  download: <><path d="M12 4v11" /><path d="m7.5 11 4.5 4.5 4.5-4.5" /><path d="M5 20h14" /></>,
  mail: <><path d="M3 6h18v12H3z" /><path d="m3.5 7 8.5 6.5L20.5 7" /></>,
  phone: <path d="M6 3h3.5l1.5 4.5-2 1.5a11 11 0 0 0 6 6l1.5-2L20.5 14.5V18a2 2 0 0 1-2.2 2C10 19.4 4.6 14 4 5.7A2 2 0 0 1 6 3Z" />,
  pin: <><path d="M12 21s7-6 7-11.2A7 7 0 0 0 5 9.8C5 15 12 21 12 21Z" /><circle cx="12" cy="10" r="2.4" /></>,
  back: <path d="M15 5 8 12l7 7" />,
  tag: <><path d="M3 12V4h8l10 10-8 8L3 12Z" /><circle cx="7.5" cy="8.5" r="1.3" /></>,
  copy: <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" /></>,
  lock: <><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
  eye: <><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="2.8" /></>,
  eyeOff: <><path d="M3 3l18 18" /><path d="M10.6 6A9.6 9.6 0 0 1 12 5.5C18 5.5 21.5 12 21.5 12a17 17 0 0 1-3 3.8" /><path d="M6.3 7.6A17 17 0 0 0 2.5 12S6 18.5 12 18.5c1.4 0 2.7-.3 3.8-.8" /></>,
  external: <><path d="M14 4h6v6" /><path d="M20 4 11 13" /><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></>,
  store: <><path d="M4 9.5 5.5 4h13L20 9.5" /><path d="M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0" /><path d="M5.5 12v8h13v-8" /></>,
};

export function Icon({ name, className = "h-5 w-5" }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      {PATHS[name]}
    </svg>
  );
}

export type Tone = "ok" | "warn" | "bad" | "info" | "neutral";

const TONES: Record<Tone, string> = {
  ok: "bg-emerald-100 text-emerald-900 ring-emerald-600/20",
  warn: "bg-amber-100 text-amber-900 ring-amber-600/25",
  bad: "bg-red-100 text-red-900 ring-red-600/20",
  info: "bg-sky-100 text-sky-900 ring-sky-600/20",
  neutral: "bg-stone-200/70 text-stone-700 ring-stone-500/15",
};

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full font-sans px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${TONES[tone]}`}>
      {children}
    </span>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-stone-900/10 bg-white shadow-[0_1px_2px_rgba(34,56,0,0.05)] ${className}`}>{children}</section>;
}

export function CardTitle({ icon, children, aside }: { icon?: IconName; children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-stone-900/10 px-5 py-3.5">
      <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-stone-600">
        {icon && <Icon name={icon} className="h-4 w-4 text-olive-700" />}
        {children}
      </h2>
      {aside}
    </div>
  );
}

export function PageHeader({ title, subtitle, back, actions }: { title: ReactNode; subtitle?: ReactNode; back?: { href: string; label: string }; actions?: ReactNode }) {
  return (
    <header className="mb-6">
      {back && (
        <Link href={back.href} className="mb-2 inline-flex items-center gap-1 text-sm font-medium text-olive-700 hover:text-olive-900">
          <Icon name="back" className="h-4 w-4" /> {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl leading-tight text-olive-900">{title}</h1>
          {subtitle && <p className="mt-1 text-stone-600">{subtitle}</p>}
        </div>
        {actions}
      </div>
    </header>
  );
}

const FLASH: Record<Tone, string> = {
  ok: "border-emerald-300 bg-emerald-50 text-emerald-900",
  warn: "border-amber-300 bg-amber-50 text-amber-950",
  bad: "border-red-300 bg-red-50 text-red-900",
  info: "border-sky-300 bg-sky-50 text-sky-900",
  neutral: "border-stone-300 bg-stone-50 text-stone-800",
};

export function Flash({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <div role={tone === "bad" ? "alert" : "status"} className={`mb-5 flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${FLASH[tone]}`}>
      <Icon name={tone === "ok" ? "check" : "alert"} className="mt-0.5 h-5 w-5 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

export const inputClass =
  "w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-[15px] text-stone-900 shadow-sm outline-none transition placeholder:text-stone-400 focus:border-olive-600 focus:ring-4 focus:ring-olive-600/15";

export const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-olive-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-olive-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive-700 disabled:cursor-not-allowed disabled:opacity-60";

export const btnSecondary =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-stone-800 shadow-sm transition hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive-700 disabled:cursor-not-allowed disabled:opacity-60";

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-stone-800">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-stone-500">{hint}</span>}
    </label>
  );
}
