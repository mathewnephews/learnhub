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
        {c.duration}
        {next && ` · ${t.search.next} ${day(next, lang)}`}
      </span>
      <div className="row between">
        <span className="price">
          {t.search.fromPrice} {money(minPrice(c.offers), lang)} <small>{t.search.perPerson}</small>
        </span>
        <span className="tag">{plural(t.search.providersCount, providers)}</span>
      </div>
    </Link>
  );
}

export { place } from "@/lib/search";
