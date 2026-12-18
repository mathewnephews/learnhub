import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CourseCard } from "@/components/CourseCard";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { plural } from "@/i18n/format";
import { getCategories, getProvider, getProviderSlugs } from "@/lib/catalog";

export async function generateStaticParams() {
  return (await getProviderSlugs()).map((slug) => ({ slug }));
}

/** Re-render at most every 5 minutes so the course list stays fresh. */
export const revalidate = 300;

export async function generateMetadata({ params }: PageProps<"/[lang]/providers/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) return {};
  const p = await getProvider(lang, slug);
  return p ? { title: p.name, description: p.about ?? undefined } : {};
}

export default async function ProviderPage({ params }: PageProps<"/[lang]/providers/[slug]">) {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  const [p, cats] = await Promise.all([getProvider(lang, slug), getCategories(lang)]);
  if (!p) notFound();
  const catName = Object.fromEntries(cats.map((c) => [c.id, c.name]));
  const fill = (s: string) => s.replace("{name}", p.name);

  return (
    <>
      <section className="band">
        <div className="wrap">
          <div className="crumb">
            <Link href={`/${lang}/courses`}>{t.provider.all}</Link>
          </div>
          <h1 style={{ fontSize: "clamp(30px,4.4vw,46px)" }}>{p.name}</h1>
          <div className="row" style={{ marginBottom: 18 }}>
            <span className="tag">{t.provider.verified}</span>
            {p.sponsored && <span className="tag sun">{t.course.sponsored}</span>}
            {p.city && <span className="tag">{p.city}</span>}
          </div>
          <div className="split" style={{ alignItems: "start" }}>
            <div>
              <h2 style={{ fontSize: 22 }}>{fill(t.provider.about)}</h2>
              {p.about && <p style={{ maxWidth: "42em" }}>{p.about}</p>}
              {p.website && (
                <p>
                  {t.provider.website}:{" "}
                  <a href={p.website} rel="noopener" target="_blank">
                    {p.website.replace(/^https?:\/\//, "")}
                  </a>
                </p>
              )}
            </div>
            {p.recognitions.length > 0 && (
              <div className="card">
                <h3>{t.provider.recognitions}</h3>
                <ul style={{ margin: 0, paddingLeft: 18 }}>
                  {p.recognitions.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </section>
      <section className="band paleband">
        <div className="wrap">
          <h2>{plural(t.provider.courses, p.courses.length, { name: p.name })}</h2>
          {p.courses.length === 0 ? (
            <p className="mute">{t.provider.none}</p>
          ) : (
            <div className="grid">
              {p.courses.map((c) => (
                <CourseCard key={c.id} c={c} lang={lang} t={t} category={catName[c.categoryId]} />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
