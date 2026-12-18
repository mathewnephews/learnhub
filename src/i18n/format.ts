import { intlLocale, type Locale } from "./config";

/** A translated string that depends on a count. */
export type Plural = { one: string; other: string };

/** Fill `{name}` placeholders in a translated string. */
export function fill(s: string, vars: Record<string, string | number> = {}) {
  return s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`));
}

export function plural(p: Plural, n: number, vars: Record<string, string | number> = {}) {
  return fill(n === 1 ? p.one : p.other, { n, ...vars });
}

export function money(cents: number, lang: Locale) {
  return new Intl.NumberFormat(intlLocale[lang], {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}

/** Format a YYYY-MM-DD date without time-zone shifts. */
export function day(iso: string, lang: Locale, long = false) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat(intlLocale[lang], {
    weekday: long ? "long" : "short",
    day: "numeric",
    month: long ? "long" : "short",
    year: long ? "numeric" : undefined,
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

/** Today's date in Brussels/Amsterdam as YYYY-MM-DD. */
export function todayIso() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Brussels" }).format(new Date());
}
