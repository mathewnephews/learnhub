"use client";

import Form from "next/form";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { day, money, plural } from "@/i18n/format";
import type { Category, City, CourseInfo } from "@/lib/catalog";
import { activeCountries, regions } from "@/lib/markets";
import {
  filterCourses,
  filtersFromParams,
  minPrice,
  nextDate,
} from "@/lib/search";
import { AutoSubmit } from "./AutoSubmit";

type Props = {
  lang: Locale;
  courses: CourseInfo[];
  cats: Category[];
  cities: City[];
  t: Pick<Dictionary, "search" | "common" | "home" | "course">;
};

/** Filters and results of the course search. Filtering runs in the browser on the loaded catalogue. */
export function SearchView({ lang, courses, cats, cities, t }: Props) {
  const sp = useSearchParams();
  const f = filtersFromParams((k) => sp.get(k));
  const results = filterCourses(courses, f);
  const catName = Object.fromEntries(cats.map((c) => [c.id, c.name]));
  // Only offer categories that have courses right now.
  const usedCats = cats.filter((c) => c.id === f.category || courses.some((x) => x.categoryId === c.id));
  // Price filters only make sense once providers list prices.
  const hasPrices = courses.some((c) => minPrice(c.offers) !== null);

  return (
    // key: remount the form so the fields show the filters after back/forward navigation
    <Form key={sp.toString()} className="layout" action={`/${lang}/courses`}>
      <AutoSubmit />
      <aside className="filters" aria-label="Filters">
        <label className="field">
          {t.search.keyword}
          <input
            name="q"
            type="search"
            defaultValue={f.q}
            placeholder={t.search.keywordPlaceholder}
          />
        </label>
        <label className="field">
          {t.search.category}
          <select name="category" defaultValue={f.category ?? ""}>
            <option value="">{t.search.allCategories}</option>
            {usedCats.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        {activeCountries.length > 1 && (
          <label className="field">
            {t.search.country}
            <select name="country" defaultValue={f.country ?? ""}>
              <option value="">{t.search.allLocations}</option>
              {activeCountries.map((c) => (
                <option key={c} value={c}>
                  {t.common.countries[c]}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="field">
          {t.search.region}
          <select name="region" defaultValue={f.region ?? ""}>
            <option value="">{t.search.allRegions}</option>
            {regions.map((r) => (
              <option key={r} value={r}>
                {t.common.regions[r]}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          {t.search.city}
          <select name="city" defaultValue={f.city ?? ""}>
            <option value="">{t.search.allLocations}</option>
            <option value="online">{t.common.online}</option>
            {cities
              .filter((c) => (!f.country || c.country === f.country) && (!f.region || c.region === f.region))
              .map((c) => (
                <option key={c.city}>{c.city}</option>
              ))}
          </select>
        </label>
        <label className="field">
          {t.search.format}
          <select name="format" defaultValue={f.format ?? ""}>
            <option value="">{t.search.anyFormat}</option>
            {(["classroom", "online", "blended"] as const).map((x) => (
              <option key={x} value={x}>
                {t.common.formats[x]}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          {t.search.language}
          <select name="language" defaultValue={f.language ?? ""}>
            <option value="">{t.search.anyLanguage}</option>
            {(["nl", "fr", "en"] as const).map((x) => (
              <option key={x} value={x}>
                {t.common.languages[x]}
              </option>
            ))}
          </select>
        </label>
        {hasPrices && (
          <label className="field">
            {t.search.maxPrice}
            <select name="max" defaultValue={f.maxEur ? String(f.maxEur) : ""}>
              <option value="">{t.search.any}</option>
              {[200, 300, 500, 1000].map((x) => (
                <option key={x} value={x}>
                  {money(x * 100, lang)}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="field">
          {t.search.from}
          <input name="from" type="date" defaultValue={f.from} />
        </label>
        <button className="btn blue" type="submit">
          {t.search.apply}
        </button>
        <Link className="btn ghost" href={`/${lang}/courses`}>
          {t.search.clear}
        </Link>
      </aside>

      <div>
        <div className="row between" style={{ marginBottom: 12 }}>
          <span className="mute" role="status">
            {plural(t.search.found, results.length)}
          </span>
          <label className="row small" style={{ fontWeight: 500 }}>
            {t.search.sort}
            <select name="sort" defaultValue={f.sort} style={{ width: "auto" }}>
              <option value="date">{t.search.sortDate}</option>
              {hasPrices && <option value="price">{t.search.sortPrice}</option>}
              <option value="name">{t.search.sortName}</option>
            </select>
          </label>
        </div>
        <div className="grid" style={{ gridTemplateColumns: "1fr" }}>
          {results.length === 0 && (
            <div className="card">
              <h3>{t.search.noneTitle}</h3>
              <p className="mute">{t.search.noneText}</p>
              <Link
                className="btn"
                href={`/${lang}/in-company`}
                style={{ justifySelf: "start" }}
              >
                {t.home.icCta}
              </Link>
            </div>
          )}
          {results.length > 0 && (
            <p className="small mute" style={{ margin: "0 0 4px" }}>
              {t.search.rankingNote} <Link href={`/${lang}/info/ranking`}>{t.search.rankingLink}</Link>
            </p>
          )}
          {results.map((c) => {
            const next = nextDate(c.offers);
            const all = [
              ...new Set(c.offers.map((o) => o.city ?? t.common.online)),
            ];
            const places =
              all.slice(0, 4).join(" · ") +
              (all.length > 4 ? ` +${all.length - 4}` : "");
            const formats = [...new Set(c.offers.map((o) => o.format))];
            return (
              <Link
                key={c.id}
                className="card result"
                href={`/${lang}/courses/${c.slug}`}
              >
                <div>
                  <span className="mute small">
                    {[catName[c.categoryId], c.duration, c.code]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                  <h3>{c.title}</h3>
                  {c.offers.some((o) => o.sponsored) && <span className="tag sun">{t.course.sponsored}</span>}
                  {c.summary && (
                    <p className="small mute" style={{ margin: 0 }}>
                      {c.summary}
                    </p>
                  )}
                  <div style={{ marginTop: 8 }}>
                    {formats.map((x) => (
                      <span key={x} className="tag">
                        {t.common.formats[x]}
                      </span>
                    ))}
                    <span className="small">{places}</span>
                  </div>
                </div>
                <div className="end">
                  <div
                    className={
                      minPrice(c.offers) === null ? "price quiet" : "price"
                    }
                  >
                    {minPrice(c.offers) === null
                      ? t.common.priceOnRequest
                      : `${t.search.fromPrice} ${money(minPrice(c.offers)!, lang)}`}
                  </div>
                  <div className="small mute">
                    {plural(t.search.offersCount, c.offers.length)}
                    {next && ` · ${t.search.next} ${day(next, lang)}`}
                  </div>
                  <span className="btn" style={{ marginTop: 8 }}>
                    {t.search.compare}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </Form>
  );
}
