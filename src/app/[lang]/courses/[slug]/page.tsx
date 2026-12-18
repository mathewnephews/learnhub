import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OfferPicker } from "@/components/OfferPicker";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { getCategories, getCourse, getCourseSlugs } from "@/lib/catalog";

export async function generateStaticParams() {
  return (await getCourseSlugs()).map((slug) => ({ slug }));
}

/** Re-render at most every 5 minutes so seats and dates stay fresh. */
export const revalidate = 300;

export async function generateMetadata({ params }: PageProps<"/[lang]/courses/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) return {};
  const c = await getCourse(lang, slug);
  return c ? { title: c.title, description: c.summary ?? undefined } : {};
}

export default async function CoursePage({ params }: PageProps<"/[lang]/courses/[slug]">) {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  const [c, cats] = await Promise.all([getCourse(lang, slug), getCategories(lang)]);
  if (!c) notFound();
  const cat = cats.find((x) => x.id === c.categoryId);

  return (
    <section className="band">
      <div className="wrap">
        <div className="crumb">
          <Link href={`/${lang}/courses`}>{t.course.all}</Link>
          {cat && (
            <>
              {" / "}
              <Link href={`/${lang}/courses?category=${cat.id}`}>{cat.name}</Link>
            </>
          )}
        </div>
        <h1 style={{ fontSize: "clamp(30px,4.4vw,46px)" }}>{c.title}</h1>
        {c.summary && <p style={{ maxWidth: "42em" }}>{c.summary}</p>}
        <dl className="facts-list">
          {(
            [
              [t.course.audience, c.audience],
              [t.course.requirements, c.requirements],
              [t.course.duration, c.duration],
              [t.course.certificate, c.certificate],
              [t.course.code, c.code],
            ] as const
          )
            .filter(([, v]) => v)
            .map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
        </dl>
        <OfferPicker
          lang={lang}
          slug={c.slug}
          offers={c.offers}
          t={{ course: t.course, common: t.common, search: t.search }}
        />
      </div>
    </section>
  );
}
