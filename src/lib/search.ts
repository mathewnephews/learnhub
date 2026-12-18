import type { Country, CourseFormat, Region, TeachLanguage } from "@/db/schema";
import { regions } from "./markets";
import type { Dictionary } from "@/i18n/dictionaries/en";
import type { CourseInfo, OfferInfo } from "./catalog";

/*
 * Search logic shared by the server and the browser. The whole upcoming catalogue is small
 * enough to filter in memory; move this into SQL once it grows to thousands of offers.
 */

export const nextDate = (o: OfferInfo[]) =>
  o.flatMap((x) => x.sessions.filter((s) => s.seatsLeft > 0).map((s) => s.date)).sort()[0] as string | undefined;
/** Lowest listed price, or null when no offer has a price. */
export const minPrice = (o: OfferInfo[]) => {
  const prices = o.map((x) => x.priceCents).filter((p): p is number => p !== null);
  return prices.length ? Math.min(...prices) : null;
};

export type SearchFilters = {
  q?: string;
  category?: string;
  country?: Country;
  region?: Region;
  city?: string;
  format?: CourseFormat;
  language?: TeachLanguage;
  maxEur?: number;
  from?: string;
  sort?: "date" | "price" | "name";
};

/** Courses with at least one offer matching the filters; only matching offers are kept. */
export function filterCourses(all: CourseInfo[], f: SearchFilters): CourseInfo[] {
  const q = f.q?.trim().toLowerCase();
  const offerOk = (o: OfferInfo) =>
    (!f.country || o.country === f.country) &&
    (!f.region || o.region === f.region) &&
    (!f.city || (f.city === "online" ? o.city === null : o.city === f.city)) &&
    (!f.format || o.format === f.format) &&
    (!f.language || o.language === f.language) &&
    (!f.maxEur || (o.priceCents !== null && o.priceCents <= f.maxEur * 100)) &&
    (!f.from || o.sessions.some((x) => x.date >= f.from!));

  const list = all
    .filter((c) => !f.category || c.categoryId === f.category)
    .filter((c) => !q || `${c.title} ${c.code ?? ""} ${c.summary ?? ""}`.toLowerCase().includes(q))
    .map((c) => ({ ...c, offers: c.offers.filter(offerOk) }))
    .filter((c) => c.offers.length > 0);

  const sort = f.sort ?? "date";
  list.sort((a, b) =>
    sort === "price"
      ? (minPrice(a.offers) ?? Infinity) - (minPrice(b.offers) ?? Infinity) || a.title.localeCompare(b.title)
      : sort === "name"
        ? a.title.localeCompare(b.title)
        : (nextDate(a.offers) ?? "9999").localeCompare(nextDate(b.offers) ?? "9999"),
  );
  return list;
}


const one = (v: string | null | undefined) => v || undefined;
const oneOf = <T extends string>(v: string | undefined, list: readonly T[]) =>
  list.includes(v as T) ? (v as T) : undefined;

/** Reads search filters from URL query parameters. */
export function filtersFromParams(get: (key: string) => string | null | undefined): SearchFilters {
  const from = one(get("from"));
  return {
    q: one(get("q")),
    category: one(get("category")),
    country: oneOf<Country>(one(get("country")), ["BE", "NL"]),
    region: oneOf<Region>(one(get("region")), regions),
    city: one(get("city")),
    format: oneOf<CourseFormat>(one(get("format")), ["classroom", "online", "blended"]),
    language: oneOf<TeachLanguage>(one(get("language")), ["nl", "fr", "en"]),
    maxEur: Number(get("max")) || undefined,
    from: from && /^\d{4}-\d{2}-\d{2}$/.test(from) ? from : undefined,
    sort: oneOf(one(get("sort")), ["date", "price", "name"] as const) ?? "date",
  };
}

/** Where an offer takes place, e.g. "Antwerpen, Belgium" or "Online". */
export function place(o: { city: string | null; country: Country }, t: Pick<Dictionary, "common">) {
  return o.city ? `${o.city}, ${t.common.countries[o.country]}` : t.common.online;
}
