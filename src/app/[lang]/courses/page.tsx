import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AutoSubmit } from "@/components/AutoSubmit";
import { place } from "@/components/CourseCard";
import type { Country, CourseFormat, TeachLanguage } from "@/db/schema";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { day, money, plural } from "@/i18n/format";
import { getCategories, getCities, minPrice, nextDate, searchCourses, type SearchFilters } from "@/lib/catalog";

export async function generateMetadata({ params }: PageProps<"/[lang]/courses">): Promise<Metadata> {
  const { lang } = await params;
  return hasLocale(lang) ? { title: getDictionary(lang).search.title } : {};
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;
const oneOf = <T extends string>(v: string | undefined, list: readonly T[]) =>
  list.includes(v as T) ? (v as T) : undefined;

export default async function Search({ params, searchParams }: PageProps<"/[lang]/courses">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  const sp = await searchParams;
  const f: SearchFilters = {
    q: one(sp.q),
    category: one(sp.category),
    country: oneOf<Country>(one(sp.country), ["BE", "NL"]),
    city: one(sp.city),
    format: oneOf<CourseFormat>(one(sp.format), ["classroom", "online", "blended"]),
    language: oneOf<TeachLanguage>(one(sp.language), ["nl", "fr", "en"]),
    maxEur: Number(one(sp.max)) || undefined,
    from: /^\d{4}-\d{2}-\d{2}$/.test(one(sp.from) ?? "") ? one(sp.from) : undefined,
    sort: oneOf(one(sp.sort), ["date", "price", "name"] as const) ?? "date",
  };
  const [cats, cities, results] = await Promise.all([getCategories(lang), getCities(), searchCourses(lang, f)]);
  const catName = Object.fromEntries(cats.map((c) => [c.id, c.name]));

  return (
    <section className="band">
      <div className="wrap">
        <h1 style={{ fontSize: "clamp(28px,4vw,40px)" }}>{t.search.title}</h1>
        <form className="layout" action={`/${lang}/courses`}>
          <AutoSubmit />
          <aside className="filters" aria-label="Filters">
            <label className="field">
              {t.search.keyword}
              <input name="q" type="search" defaultValue={f.q} placeholder={t.search.keywordPlaceholder} />
            </label>
            <label className="field">
              {t.search.category}
              <select name="category" defaultValue={f.category ?? ""}>
                <option value="">{t.search.allCategories}</option>
                {cats.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </label>
            <label className="field">
              {t.search.country}
              <select name="country" defaultValue={f.country ?? ""}>
                <option value="">{t.search.allLocations}</option>
                <option value="BE">{t.common.countries.BE}</option>
                <option value="NL">{t.common.countries.NL}</option>
              </select>
            </label>
            <label className="field">
              {t.search.city}
              <select name="city" defaultValue={f.city ?? ""}>
                <option value="">{t.search.allLocations}</option>
                <option value="online">{t.common.online}</option>
                {cities
                  .filter((c) => !f.country || c.country === f.country)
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
                  <option key={x} value={x}>{t.common.formats[x]}</option>
                ))}
              </select>
            </label>
            <label className="field">
              {t.search.language}
              <select name="language" defaultValue={f.language ?? ""}>
                <option value="">{t.search.anyLanguage}</option>
                {(["nl", "fr", "en"] as const).map((x) => (
                  <option key={x} value={x}>{t.common.languages[x]}</option>
                ))}
              </select>
            </label>
            <label className="field">
              {t.search.maxPrice}
              <select name="max" defaultValue={f.maxEur ? String(f.maxEur) : ""}>
                <option value="">{t.search.any}</option>
                {[200, 300, 500, 1000].map((x) => (
                  <option key={x} value={x}>{money(x * 100, lang)}</option>
                ))}
              </select>
            </label>
            <label className="field">
              {t.search.from}
              <input name="from" type="date" defaultValue={f.from} />
            </label>
            <button className="btn blue" type="submit">{t.search.apply}</button>
            <Link className="btn ghost" href={`/${lang}/courses`}>{t.search.clear}</Link>
          </aside>

          <div>
            <div className="row between" style={{ marginBottom: 12 }}>
              <span className="mute" role="status">{plural(t.search.found, results.length)}</span>
              <label className="row small" style={{ fontWeight: 500 }}>
                {t.search.sort}
                <select name="sort" defaultValue={f.sort} style={{ width: "auto" }}>
                  <option value="date">{t.search.sortDate}</option>
                  <option value="price">{t.search.sortPrice}</option>
                  <option value="name">{t.search.sortName}</option>
                </select>
              </label>
            </div>
            <div className="grid" style={{ gridTemplateColumns: "1fr" }}>
              {results.length === 0 && (
                <div className="card">
                  <h3>{t.search.noneTitle}</h3>
                  <p className="mute">{t.search.noneText}</p>
                  <Link className="btn" href={`/${lang}/in-company`} style={{ justifySelf: "start" }}>
                    {t.home.icCta}
                  </Link>
                </div>
              )}
              {results.map((c) => {
                const next = nextDate(c.offers);
                const places = [...new Set(c.offers.map((o) => place(o, t)))].join(" · ");
                const formats = [...new Set(c.offers.map((o) => o.format))];
                return (
                  <Link key={c.id} className="card result" href={`/${lang}/courses/${c.slug}`}>
                    <div>
                      <span className="mute small">{catName[c.categoryId]} · {c.duration}</span>
                      <h3>{c.title}</h3>
                      <p className="small mute" style={{ margin: 0 }}>{c.summary}</p>
                      <div style={{ marginTop: 8 }}>
                        {formats.map((x) => (
                          <span key={x} className="tag">{t.common.formats[x]}</span>
                        ))}
                        <span className="small">{places}</span>
                      </div>
                    </div>
                    <div className="end">
                      <div className="price">{t.search.fromPrice} {money(minPrice(c.offers), lang)}</div>
                      <div className="small mute">
                        {plural(t.search.offersCount, c.offers.length)}
                        {next && ` · ${t.search.next} ${day(next, lang)}`}
                      </div>
                      <span className="btn" style={{ marginTop: 8 }}>{t.search.compare}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
