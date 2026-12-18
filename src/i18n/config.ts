export const locales = ["nl", "fr", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "nl";

export const hasLocale = (l: string): l is Locale => (locales as readonly string[]).includes(l);

/** Intl locale used for dates and money per site language. */
export const intlLocale: Record<Locale, string> = { nl: "nl-BE", fr: "fr-BE", en: "en-GB" };

export const localeNames: Record<Locale, string> = { nl: "Nederlands", fr: "Français", en: "English" };

/** Pick the column for the current language, e.g. pick(row, "title", "fr") -> row.titleFr. */
export function pick<R extends Record<`${K}Nl` | `${K}Fr` | `${K}En`, string | null>, K extends string>(
  row: R,
  key: K,
  lang: Locale,
): R[`${K}Nl`] {
  const suffix = lang === "nl" ? "Nl" : lang === "fr" ? "Fr" : "En";
  return row[`${key}${suffix}` as `${K}Nl`];
}
