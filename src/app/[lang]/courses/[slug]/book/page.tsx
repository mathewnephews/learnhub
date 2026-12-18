import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { BookingForm } from "@/components/BookingForm";
import { place } from "@/components/CourseCard";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { day, todayIso } from "@/i18n/format";
import { getSession, vatRateBps } from "@/lib/catalog";

export async function generateMetadata({ params }: PageProps<"/[lang]/courses/[slug]/book">): Promise<Metadata> {
  const { lang } = await params;
  return hasLocale(lang) ? { title: getDictionary(lang).booking.title, robots: { index: false } } : {};
}

export default async function BookPage({ params, searchParams }: PageProps<"/[lang]/courses/[slug]/book">) {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  const sp = await searchParams;
  const s = await getSession(lang, Number(sp.session));
  if (!s || s.courseSlug !== slug || !s.active || s.seatsLeft <= 0 || s.date < todayIso()) {
    redirect(`/${lang}/courses/${slug}`);
  }

  return (
    <section className="band">
      <div className="wrap">
        <div className="crumb">
          <Link href={`/${lang}/courses/${slug}`}>{t.booking.back}</Link>
        </div>
        <h1 style={{ fontSize: "clamp(28px,4vw,40px)" }}>{t.booking.title}</h1>
        <BookingForm
          lang={lang}
          sessionId={s.id}
          seatsLeft={s.seatsLeft}
          initialSeats={Number(sp.n) || 1}
          priceCents={s.priceCents}
          vatRateBps={vatRateBps[s.country]}
          t={{ booking: t.booking, course: t.course, errors: t.errors }}
          summary={
            <>
              <h3 style={{ margin: 0 }}>{s.courseTitle}</h3>
              <div className="small">
                {s.provider}
                <br />
                {day(s.date, lang)} · {place(s, t)} · {t.common.languages[s.language]}
              </div>
            </>
          }
        />
      </div>
    </section>
  );
}
