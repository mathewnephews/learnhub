import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BookingStart } from "@/components/BookingForm";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { getCourse, getCourseSlugs, vatRateBps } from "@/lib/catalog";

export async function generateStaticParams() {
  return (await getCourseSlugs()).map((slug) => ({ slug }));
}

/** Re-render at most every minute: the server re-checks seats when the booking is sent. */
export const revalidate = 60;

export async function generateMetadata({ params }: PageProps<"/[lang]/courses/[slug]/book">): Promise<Metadata> {
  const { lang } = await params;
  return hasLocale(lang) ? { title: getDictionary(lang).booking.title, robots: { index: false } } : {};
}

export default async function BookPage({ params }: PageProps<"/[lang]/courses/[slug]/book">) {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  const course = await getCourse(lang, slug);
  if (!course) notFound();

  return (
    <section className="band">
      <div className="wrap">
        <div className="crumb">
          <Link href={`/${lang}/courses/${slug}`}>{t.booking.back}</Link>
        </div>
        <h1 style={{ fontSize: "clamp(28px,4vw,40px)" }}>{t.booking.title}</h1>
        <Suspense>
          <BookingStart
            lang={lang}
            course={{ slug: course.slug, title: course.title, offers: course.offers }}
            vatRateBps={vatRateBps}
            t={{ booking: t.booking, course: t.course, errors: t.errors, common: t.common, done: t.done, search: t.search, demo: t.demo }}
          />
        </Suspense>
      </div>
    </section>
  );
}
