import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SearchView } from "@/components/SearchView";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { getCatalog, getCategories, getCities } from "@/lib/catalog";

/** Re-render at most every 5 minutes so seats and dates stay fresh. */
export const revalidate = 300;

export async function generateMetadata({ params }: PageProps<"/[lang]/courses">): Promise<Metadata> {
  const { lang } = await params;
  return hasLocale(lang) ? { title: getDictionary(lang).search.title } : {};
}

export default async function Search({ params }: PageProps<"/[lang]/courses">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  const [courses, cats, cities] = await Promise.all([getCatalog(lang), getCategories(lang), getCities()]);

  return (
    <section className="band">
      <div className="wrap">
        <h1 style={{ fontSize: "clamp(28px,4vw,40px)" }}>{t.search.title}</h1>
        <Suspense>
          <SearchView
            lang={lang}
            courses={courses}
            cats={cats}
            cities={cities}
            t={{ search: t.search, common: t.common, home: t.home, course: t.course }}
          />
        </Suspense>
      </div>
    </section>
  );
}
