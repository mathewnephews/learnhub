"use client";

import { useActionState, useState } from "react";
import { createBooking, type FormState } from "@/app/actions";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { fill, money } from "@/i18n/format";

type Props = {
  lang: Locale;
  sessionId: number;
  seatsLeft: number;
  initialSeats: number;
  priceCents: number;
  vatRateBps: number;
  summary: React.ReactNode;
  t: Pick<Dictionary, "booking" | "course" | "errors">;
};

export function BookingForm({ lang, sessionId, seatsLeft, initialSeats, priceCents, vatRateBps, summary, t }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(createBooking, {});
  const [names, setNames] = useState<string[]>(() => Array(Math.max(1, Math.min(initialSeats, seatsLeft))).fill(""));
  const v = (f: string) => state.values?.[f];
  const bad = (f: string) => state.fields?.some((x) => x === f || x.startsWith(`${f}.`)) || undefined;

  const net = names.length * priceCents;
  const vat = Math.round((net * vatRateBps) / 10000);

  return (
    <div className="layout side-right">
      <form className="form" action={action} noValidate>
        <input type="hidden" name="lang" value={lang} />
        <input type="hidden" name="sessionId" value={sessionId} />
        {state.error && (
          <div className="alert full" role="alert">
            {state.error === "generic" ? t.errors.generic : t.booking.errors[state.error]}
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
        <div className="line"><span>{names.length} × {money(priceCents, lang)}</span><span>{money(net, lang)}</span></div>
        <div className="line small mute"><span>{fill(t.booking.vatLine, { pct: vatRateBps / 100 })}</span><span>{money(vat, lang)}</span></div>
        <div className="line tot"><span>{t.course.total}</span><span>{money(net + vat, lang)}</span></div>
        <span className="small mute">{t.booking.payment}</span>
      </aside>
    </div>
  );
}
