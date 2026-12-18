"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState, useState } from "react";
import { createBooking, type FormState } from "@/app/actions";
import type { Country } from "@/db/schema";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { day, fill, money, plural } from "@/i18n/format";
import type { OfferInfo } from "@/lib/catalog";
import { place } from "@/lib/search";

type StartProps = {
  lang: Locale;
  course: { slug: string; title: string; offers: OfferInfo[] };
  vatRateBps: Record<Country, number>;
  t: Pick<Dictionary, "booking" | "course" | "errors" | "common" | "done" | "search" | "demo">;
};

/** Reads the chosen session from the URL (?session=ID&n=SEATS) and shows the booking form. */
export function BookingStart({ lang, course, vatRateBps, t }: StartProps) {
  const sp = useSearchParams();
  const id = Number(sp.get("session"));
  const offer = course.offers.find((o) => o.sessions.some((s) => s.id === id));
  const session = offer?.sessions.find((s) => s.id === id);
  if (!offer || !session || session.seatsLeft <= 0) {
    return (
      <div className="alert" role="alert">
        {t.booking.errors.gone}{" "}
        <Link href={`/${lang}/courses/${course.slug}`}>{t.booking.back}</Link>
      </div>
    );
  }
  return (
    <BookingForm
      lang={lang}
      sessionId={session.id}
      seatsLeft={session.seatsLeft}
      initialSeats={Number(sp.get("n")) || 1}
      priceCents={offer.priceCents}
      vatRateBps={vatRateBps[offer.country]}
      t={t}
      done={(n) => plural(t.done.text, n, { course: course.title, provider: offer.provider, date: day(session.date, lang, true), place: place(offer, t) })}
      summary={
        <>
          <h3 style={{ margin: 0 }}>{course.title}</h3>
          <div className="small">
            {offer.provider}
            <br />
            {day(session.date, lang)} · {place(offer, t)} · {t.common.languages[offer.language]}
          </div>
        </>
      }
    />
  );
}

type Props = {
  lang: Locale;
  sessionId: number;
  seatsLeft: number;
  initialSeats: number;
  priceCents: number | null;
  vatRateBps: number;
  summary: React.ReactNode;
  /** Confirmation text for the static demo, which shows the result in place. */
  done: (seats: number) => string;
  t: Pick<Dictionary, "booking" | "course" | "errors" | "done" | "demo">;
};

function BookingForm({ lang, sessionId, seatsLeft, initialSeats, priceCents, vatRateBps, summary, done, t }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(createBooking, {});
  const [names, setNames] = useState<string[]>(() => Array(Math.max(1, Math.min(initialSeats, seatsLeft))).fill(""));
  const v = (f: string) => state.values?.[f];
  const bad = (f: string) => state.fields?.some((x) => x === f || x.startsWith(`${f}.`)) || undefined;

  const net = names.length * (priceCents ?? 0);
  const vat = Math.round((net * vatRateBps) / 10000);

  if (state.ok) {
    return (
      <div className="success" role="status">
        <h2>{t.done.title}</h2>
        <p>{done(names.length)}</p>
        {state.demo && <p className="small">{t.demo.note}</p>}
      </div>
    );
  }

  return (
    <div className="layout side-right">
      <form className="form" action={action} noValidate>
        <input type="hidden" name="lang" value={lang} />
        <input type="hidden" name="sessionId" value={sessionId} />
        {state.error && (
          <div className="alert full" role="alert">
            {state.error === "invalid" || state.error === "seats" || state.error === "gone" ? t.booking.errors[state.error] : t.errors.generic}
          </div>
        )}
        <h3 className="full">{t.booking.company}</h3>
        <label className="field">
          {t.booking.companyName}
          <input name="companyName" defaultValue={v("companyName")} required autoComplete="organization" aria-invalid={bad("companyName")} />
        </label>
        <label className="field">
          {t.booking.vat}
          <input name="vatNumber" defaultValue={v("vatNumber")} placeholder="BE0123456789" />
        </label>
        <label className="field">
          {t.booking.contact}
          <input name="contactName" defaultValue={v("contactName")} required autoComplete="name" aria-invalid={bad("contactName")} />
        </label>
        <label className="field">
          {t.booking.email}
          <input name="email" defaultValue={v("email")} type="email" required autoComplete="email" aria-invalid={bad("email")} />
        </label>
        <label className="field">
          {t.booking.phone}
          <input name="phone" defaultValue={v("phone")} type="tel" autoComplete="tel" />
        </label>
        <label className="field">
          {t.booking.po}
          <input name="purchaseOrder" defaultValue={v("purchaseOrder")} />
        </label>

        <h3 className="full" style={{ marginTop: 10 }}>{t.booking.participants}</h3>
        <div className="full" style={{ display: "grid", gap: 10 }}>
          {names.map((v, i) => (
            <label className="field" key={i}>
              {fill(t.booking.participantName, { i: i + 1 })}
              <input
                name="participant"
                required
                value={v}
                aria-invalid={bad(`participants.${i}`)}
                onChange={(e) => setNames(names.map((x, j) => (j === i ? e.target.value : x)))}
              />
            </label>
          ))}
        </div>
        <div className="full row">
          <button type="button" className="btn ghost" disabled={names.length >= seatsLeft} onClick={() => setNames([...names, ""])}>
            {t.booking.add}
          </button>
          <button type="button" className="btn ghost" disabled={names.length <= 1} onClick={() => setNames(names.slice(0, -1))}>
            {t.booking.remove}
          </button>
        </div>
        <label className="full chk">
          <input name="terms" type="checkbox" required defaultChecked={v("terms") === "on"} aria-invalid={bad("terms")} />
          {t.booking.terms}
        </label>
        <div className="full">
          <button className="btn blue" type="submit" disabled={pending}>
            {pending ? t.booking.sending : t.booking.confirm}
          </button>
        </div>
      </form>

      <aside className="summary">
        {summary}
        {priceCents === null ? (
          <p className="small mute" style={{ margin: 0 }}>{t.course.priceNote}</p>
        ) : (
          <>
            <div className="line"><span>{names.length} × {money(priceCents, lang)}</span><span>{money(net, lang)}</span></div>
            <div className="line small mute"><span>{fill(t.booking.vatLine, { pct: vatRateBps / 100 })}</span><span>{money(vat, lang)}</span></div>
            <div className="line tot"><span>{t.course.total}</span><span>{money(net + vat, lang)}</span></div>
          </>
        )}
        <span className="small mute">{priceCents === null ? t.booking.payment : t.booking.payOnline}</span>
      </aside>
    </div>
  );
}
