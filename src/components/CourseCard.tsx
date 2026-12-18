import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { day, money, plural } from "@/i18n/format";
import type { CourseInfo } from "@/lib/catalog";
import { minPrice, nextDate } from "@/lib/search";

export function CourseCard({ c, lang, t, category }: { c: CourseInfo; lang: Locale; t: Dictionary; category?: string }) {
  const providers = new Set(c.offers.map((o) => o.provider)).size;
  const next = nextDate(c.offers);
  return (
    <Link className="card" href={`/${lang}/courses/${c.slug}`}>
      {category && <span className="mute small">{category}</span>}
      <h3>{c.title}</h3>
      <span className="small">
        {[c.duration, next && `${t.search.next} ${day(next, lang)}`].filter(Boolean).join(" · ")}
      </span>
      <div className="row between">
        <span className={minPrice(c.offers) === null ? "price quiet" : "price"}>
          <PriceFrom offers={c.offers} lang={lang} t={t} />
        </span>
        <span className="tag">{plural(t.search.providersCount, providers)}</span>
      </div>
    </Link>
  );
}

export { place } from "@/lib/search";

/** "from €215 per person", or "Price on request" when no offer lists a price. */
export function PriceFrom({ offers, lang, t }: { offers: CourseInfo["offers"]; lang: Locale; t: Pick<Dictionary, "search" | "common"> }) {
  const p = minPrice(offers);
  if (p === null) return <>{t.common.priceOnRequest}</>;
  return (
    <>
      {t.search.fromPrice} {money(p, lang)} <small>{t.search.perPerson}</small>
    </>
  );
}
