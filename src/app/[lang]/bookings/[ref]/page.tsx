import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { place } from "@/lib/search";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { day, plural } from "@/i18n/format";
import { getBooking } from "@/lib/catalog";

/** The static demo needs one page here; it shows "not found", since demo bookings aren't saved. */
export function generateStaticParams() {
  return process.env.STATIC_DEMO === "1" ? [{ ref: "demo" }] : [];
}

export async function generateMetadata({ params }: PageProps<"/[lang]/bookings/[ref]">): Promise<Metadata> {
  const { lang } = await params;
  return hasLocale(lang) ? { title: getDictionary(lang).done.title, robots: { index: false } } : {};
}

export default async function BookingDone({ params }: PageProps<"/[lang]/bookings/[ref]">) {
  const { lang, ref } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  const b = await getBooking(lang, ref);
  if (!b) notFound();

  return (
    <section className="band">
      <div className="wrap centered">
        <svg width="84" height="84" viewBox="0 0 84 84" aria-hidden="true">
          <circle cx="42" cy="42" r="40" fill="#ffcf3a" />
          <path d="M26 43l11 11 22-24" fill="none" stroke="#121429" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <h1>{b.paymentStatus === "failed" ? t.payment.failed : t.done.title}</h1>
        {b.paymentStatus !== "none" && (
          <p className={b.paymentStatus === "failed" ? "alert" : "success"}>{t.payment.status[b.paymentStatus]}</p>
        )}
        <p style={{ maxWidth: "36em" }}>
          {plural(t.done.text, b.seats, {
            course: b.session.courseTitle,
            provider: b.session.provider,
            date: day(b.session.date, lang, true),
            place: place(b.session, t),
          })}
        </p>
        <p>
          {t.done.reference}: <b>{b.reference}</b>
        </p>
        <p className="mute small" style={{ maxWidth: "36em" }}>{t.done.next}</p>
        <div className="row" style={{ justifyContent: "center" }}>
          <Link className="btn blue" href={`/${lang}/courses`}>{t.done.another}</Link>
          <Link className="btn ghost" href={`/${lang}`}>{t.done.home}</Link>
        </div>
      </div>
    </section>
  );
}
