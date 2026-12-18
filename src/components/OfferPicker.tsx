"use client";

import Link from "next/link";
import { useState } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { day, money, plural } from "@/i18n/format";
import type { OfferInfo } from "@/lib/catalog";

type Props = {
  lang: Locale;
  slug: string;
  offers: OfferInfo[];
  t: Pick<Dictionary, "course" | "common" | "search">;
};

export function OfferPicker({ lang, slug, offers, t }: Props) {
  const first = offers.flatMap((o) => o.sessions.filter((s) => s.seatsLeft > 0).map((s) => ({ o: o.id, s: s.id })))[0];
  const [sel, setSel] = useState(first);
  const [n, setN] = useState(1);
  const prices = offers.map((o) => o.priceCents).filter((p): p is number => p !== null);
  const lowest = prices.length > 1 ? Math.min(...prices) : null;

  const offer = offers.find((o) => o.id === sel?.o);
  const session = offer?.sessions.find((s) => s.id === sel?.s);
  const max = session?.seatsLeft ?? 1;
  const seats = Math.min(n, max);
  const where = (o: OfferInfo) => (o.city ? `${o.city}, ${t.common.countries[o.country]}` : t.common.online);

  return (
    <div className="layout side-right">
      <div>
        <h2 style={{ fontSize: 26 }}>{plural(t.course.compareTitle, offers.length)}</h2>
        <div style={{ display: "grid", gap: 14 }}>
          {offers.map((o) => {
            return (
              <div key={o.id} className={`offer${o.id === sel?.o ? " selected" : ""}`}>
                <div className="row between">
                  <div>
                    <h3 style={{ margin: 0 }}>
                      <Link href={`/${lang}/providers/${o.providerSlug}`} title={t.course.providerLink}>
                        {o.provider}
                      </Link>
                      {o.sponsored && <span className="tag sun" style={{ marginLeft: 8 }}>{t.course.sponsored}</span>}
                    </h3>
                    <span className="small mute">
                      {where(o)} · {t.common.formats[o.format]} · {t.common.languages[o.language]}
                    </span>
                  </div>
                  <div className="price">
                    {o.priceCents === null ? (
                      <small>{t.common.priceOnRequest}</small>
                    ) : (
                      <>
                        {money(o.priceCents, lang)} <small>{t.search.perPerson}, {t.common.exclVat}</small>
                      </>
                    )}
                    {o.priceCents !== null && o.priceCents === lowest && (
                      <div><span className="tag sun">{t.course.lowest}</span></div>
                    )}
                  </div>
                </div>
                {o.sessions.length === 0 ? (
                  <p className="small mute" style={{ margin: 0 }}>{t.course.noSessions}</p>
                ) : (
                  <>
                    <div className="sessions">
                      {o.sessions.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          className="btn sess"
                          disabled={s.seatsLeft <= 0}
                          aria-pressed={s.id === sel?.s}
                          onClick={() => setSel({ o: o.id, s: s.id })}
                        >
                          {day(s.date, lang)}
                          <span className="left">
                            {s.seatsLeft > 0 ? plural(t.common.seatsLeft, s.seatsLeft) : t.common.full}
                          </span>
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <aside className="summary" aria-live="polite">
        <h3 style={{ margin: 0 }}>{t.course.yourSelection}</h3>
        {offer && session ? (
          <>
            <div className="small">
              {offer.provider}
              <br />
              {day(session.date, lang)} · {where(offer)}
            </div>
            <div className="field small" style={{ fontWeight: 600 }}>
              {t.course.participants}
              <div className="stepper">
                <button type="button" className="btn ghost" aria-label={t.course.fewer} disabled={seats <= 1} onClick={() => setN(Math.max(1, seats - 1))}>−</button>
                <b>{seats}</b>
                <button type="button" className="btn ghost" aria-label={t.course.more} disabled={seats >= max} onClick={() => setN(Math.min(max, seats + 1))}>+</button>
              </div>
            </div>
            {offer.priceCents === null ? (
              <p className="small mute" style={{ margin: 0 }}>{t.course.priceNote}</p>
            ) : (
              <>
                <div className="line"><span>{seats} × {money(offer.priceCents, lang)}</span><span>{money(seats * offer.priceCents, lang)}</span></div>
                <div className="line small mute"><span>{t.course.platformFee}</span><span>{money(0, lang)}</span></div>
                <div className="line tot"><span>{t.course.total}</span><span>{money(seats * offer.priceCents, lang)}</span></div>
              </>
            )}
            <span className="small mute">{offer.priceCents !== null && `${t.common.exclVat} · `}{plural(t.common.seatsLeft, max)}</span>
            <Link className="btn blue" href={`/${lang}/courses/${slug}/book?session=${session.id}&n=${seats}`}>
              {plural(t.course.bookN, seats)}
            </Link>
          </>
        ) : (
          <p className="small mute">{t.course.pickDate}</p>
        )}
      </aside>
    </div>
  );
}
