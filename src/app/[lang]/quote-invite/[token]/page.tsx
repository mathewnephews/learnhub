import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { QuoteOfferForm } from "@/components/QuoteForms";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { fill, plural } from "@/i18n/format";
import { demoInvite, getInvite } from "@/lib/quotes";

const demo = process.env.STATIC_DEMO === "1";

/**
 * The static demo has one example page; real invites have a private, unguessable link.
 * Pages render on first visit; the quote actions refresh them when quotes change.
 */
export function generateStaticParams() {
  return demo ? [{ token: "demo" }] : [];
}

export async function generateMetadata({ params }: PageProps<"/[lang]/quote-invite/[token]">): Promise<Metadata> {
  const { lang } = await params;
  return hasLocale(lang) ? { title: getDictionary(lang).quotes.yourQuote, robots: { index: false } } : {};
}

/** A provider's private page for an in-company request: read it and send a quote. */
export default async function QuoteInvitePage({ params }: PageProps<"/[lang]/quote-invite/[token]">) {
  const { lang, token } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  const q = t.quotes;
  const inv = demo && token === "demo" ? demoInvite() : await getInvite(token);
  if (!inv) notFound();
  const r = inv.request;
  const i = t.inCompany;

  const rows: [string, string | null][] = [
    [i.topic, r.topic],
    [i.count, plural(q.participants, r.participants)],
    [i.period, r.period],
    [i.postcode, r.postcode],
    [i.language, t.common.languages[r.language]],
    [i.notes, r.notes],
  ];

  return (
    <section className="band">
      <div className="wrap">
        <h1 style={{ fontSize: "clamp(30px,4.4vw,46px)" }}>{fill(q.inviteTitle, { company: r.companyName })}</h1>
        {demo && <p className="alert">{q.example}</p>}
        <p style={{ maxWidth: "42em" }}>{q.inviteLead}</p>
        <dl className="facts-list">
          {rows
            .filter(([, v]) => v)
            .map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
        </dl>
        <h2 style={{ fontSize: 26 }}>{q.yourQuote}</h2>
        {inv.quote?.status === "accepted" ? (
          <p className="success">{q.yoursAccepted}</p>
        ) : inv.quote?.status === "declined" ? (
          <p className="mute">{q.yoursDeclined}</p>
        ) : r.status !== "sent" ? (
          <p className="mute">{q.gone}</p>
        ) : (
          <QuoteOfferForm
            lang={lang}
            token={inv.token}
            initial={inv.quote && { total: inv.quote.totalCents / 100, dates: inv.quote.dates, message: inv.quote.message }}
            t={{ quotes: q, errors: t.errors, booking: t.booking, demo: t.demo }}
          />
        )}
      </div>
    </section>
  );
}
