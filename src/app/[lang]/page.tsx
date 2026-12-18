import Form from "next/form";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CourseCard } from "@/components/CourseCard";
import { CategoryIcon, HeroArt } from "@/components/Icons";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { getCategories, getCities, getStats, searchCourses } from "@/lib/catalog";
import { regions } from "@/lib/markets";

/** Re-render at most every 5 minutes so counts and dates stay fresh. */
export const revalidate = 300;

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  const [cats, cities, stats, soon] = await Promise.all([
    getCategories(lang),
    getCities(),
    getStats(),
    searchCourses(lang, { sort: "date" }),
  ]);
  const catName = Object.fromEntries(cats.map((c) => [c.id, c.name]));
  // Categories without upcoming courses stay hidden until a provider adds some.
  const usedCats = cats.filter((c) => soon.some((x) => x.categoryId === c.id));

  return (
    <>
      <section className="hero band">
        <div className="wrap">
          <div>
            <p className="eyebrow">{t.home.slogan}</p>
            <h1>{t.home.title}</h1>
            <p className="lead">{t.home.lead}</p>
            <Form className="searchbox" action={`/${lang}/courses`}>
              <label className="field q">
                {t.home.searchWhat}
                <input name="q" placeholder={t.home.searchPlaceholder} />
              </label>
              <label className="field">
                {t.home.searchWhere}
                <select name="city" defaultValue="">
                  <option value="">{t.search.allLocations}</option>
                  <option value="online">{t.common.online}</option>
                  {regions.filter((r) => cities.some((x) => x.region === r)).map((r) => (
                    <optgroup key={r} label={t.common.regions[r]}>
                      {cities
                        .filter((x) => x.region === r)
                        .map((x) => (
                          <option key={x.city}>{x.city}</option>
                        ))}
                    </optgroup>
                  ))}
                </select>
              </label>
              <label className="field">
                {t.home.searchFrom}
                <input name="from" type="date" />
              </label>
              <button className="btn blue" type="submit">
                {t.home.search}
              </button>
            </Form>
            <div className="facts">
              <div><b>{stats.courses}</b><span>{t.home.courseTypes}</span></div>
              <div><b>{stats.offers}</b><span>{t.home.offers}</span></div>
              <div><b>{stats.providers}</b><span>{t.home.providers}</span></div>
            </div>
          </div>
          <HeroArt label={t.home.title} />
        </div>
      </section>

      <section className="band">
        <div className="wrap">
          <h2>{t.home.categories}</h2>
          <div className="cats">
            {usedCats.map((c) => (
              <Link key={c.id} className="cat" href={`/${lang}/courses?category=${c.id}`}>
                <CategoryIcon name={c.icon} />
                <span>{c.name}</span>
                <small>{c.desc}</small>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="band paleband" id="how">
        <div className="wrap">
          <h2>{t.home.howTitle}</h2>
          <div className="steps">
            {t.home.how.map((s) => (
              <div className="step" key={s.k}>
                <b>{s.k}</b>
                <h3>{s.t}</h3>
                <p className="mute">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="band">
        <div className="wrap">
          <div className="row between">
            <h2>{t.home.soon}</h2>
            <Link href={`/${lang}/courses`} className="small">
              {t.home.seeAll}
            </Link>
          </div>
          <div className="grid">
            {soon.slice(0, 6).map((c) => (
              <CourseCard key={c.id} c={c} lang={lang} t={t} category={catName[c.categoryId]} />
            ))}
          </div>
        </div>
      </section>

      <section className="band sunband">
        <div className="wrap split">
          <div>
            <h2>{t.home.icTitle}</h2>
            <p>{t.home.icText}</p>
            <Link className="btn dark" href={`/${lang}/in-company`}>
              {t.home.icCta}
            </Link>
          </div>
          <div>
            <h2>{t.home.pTitle}</h2>
            <p>{t.home.pText}</p>
            <Link className="btn ghost" href={`/${lang}/partners`}>
              {t.home.pCta}
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
