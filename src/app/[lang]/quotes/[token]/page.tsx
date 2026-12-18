import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AcceptQuote } from "@/components/QuoteForms";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { fill, money, plural } from "@/i18n/format";
import { demoQuoteRequest, getQuoteRequest } from "@/lib/quotes";

const demo = process.env.STATIC_DEMO === "1";

/**
 * The static demo has one example page; real requests have a private, unguessable link.
 * Pages render on first visit; the quote actions refresh them when quotes change.
 */
export function generateStaticParams() {
  return demo ? [{ token: "demo" }] : [];
}

export async function generateMetadata({ params }: PageProps<"/[lang]/quotes/[token]">): Promise<Metadata> {
  const { lang } = await params;
  return hasLocale(lang) ? { title: getDictionary(lang).quotes.title, robots: { index: false } } : {};
}

/** The customer's page for an in-company request: compare quotes and pick one. */
export default async function QuoteRequestPage({ params }: PageProps<"/[lang]/quotes/[token]">) {
  const { lang, token } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  const q = t.quotes;
  const r = demo && token === "demo" ? demoQuoteRequest() : await getQuoteRequest(token);
  if (!r) notFound();
  const chosen = r.quotes.find((x) => x.status === "accepted");
  const open = r.status === "sent";

  return (
    <section className="band">
      <div className="wrap">
        <h1 style={{ fontSize: "clamp(30px,4.4vw,46px)" }}>{q.title}</h1>
        {demo && <p className="alert">{q.example}</p>}
        <div className="row" style={{ marginBottom: 10 }}>
          <span className="tag">{r.topic}</span>
          <span className="tag">{plural(q.participants, r.participants)}</span>
          {r.period && <span className="tag">{r.period}</span>}
          <span className="tag">{r.postcode}</span>
          <span className="tag">{t.common.languages[r.language]}</span>
        </div>
        <p className="small mute">
          {plural(q.sentTo, r.invited)} · {q.keepLink}
        </p>

        {chosen && <p className="success">{fill(q.accepted, { provider: chosen.provider })}</p>}

        {r.quotes.length === 0 ? (
          <p className="mute" style={{ marginTop: 24 }}>{q.waiting}</p>
        ) : (
          <>
            <h2 style={{ fontSize: 26, marginTop: 24 }}>{plural(q.compare, r.quotes.length)}</h2>
            <div style={{ display: "grid", gap: 14, maxWidth: 860 }}>
              {r.quotes.map((x) => (
                <div key={x.id} className={`offer${x.status === "accepted" ? " selected" : ""}`}>
                  <div className="row between">
                    <div>
                      <h3 style={{ margin: 0 }}>
                        {x.providerSlug ? <Link href={`/${lang}/providers/${x.providerSlug}`}>{x.provider}</Link> : x.provider}
                      </h3>
                      <span className="small mute">
                        {q.dates}: {x.dates}
                      </span>
                    </div>
                    <div className="price">
                      {money(x.totalCents, lang)} <small>{t.common.exclVat}</small>
                      <div className="small mute">
                        {money(Math.round(x.totalCents / r.participants), lang)} {t.search.perPerson}
                      </div>
                    </div>
                  </div>
                  {x.message && <p className="small" style={{ margin: 0 }}>{x.message}</p>}
                  <div>
                    {x.status === "accepted" && <span className="tag sun">{q.chosen}</span>}
                    {x.status === "declined" && <span className="tag">{q.declined}</span>}
                    {open && x.status === "open" && (
                      <AcceptQuote lang={lang} token={r.token} quoteId={x.id} t={{ quotes: q, errors: t.errors, booking: t.booking, demo: t.demo }} />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
