import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { QuoteForm } from "@/components/LeadForms";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { searchCourses } from "@/lib/catalog";

/** Re-render at most every 5 minutes so counts and dates stay fresh. */
export const revalidate = 300;

export async function generateMetadata({ params }: PageProps<"/[lang]/in-company">): Promise<Metadata> {
  const { lang } = await params;
  return hasLocale(lang) ? { title: getDictionary(lang).nav.inCompany } : {};
}

export default async function InCompany({ params }: PageProps<"/[lang]/in-company">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  const courses = await searchCourses(lang, { sort: "name" });
  return (
    <>
      <section className="band sunband">
        <div className="wrap">
          <h1>{t.inCompany.title}</h1>
          <p style={{ maxWidth: "40em" }}>{t.inCompany.lead}</p>
        </div>
      </section>
      <section className="band">
        <div className="wrap">
          <QuoteForm
            lang={lang}
            topics={courses.map((c) => c.title)}
            t={{ inCompany: t.inCompany, common: t.common, errors: t.errors, booking: t.booking, demo: t.demo, quotes: t.quotes }}
          />
        </div>
      </section>
    </>
  );
}
