"use client";

import { useActionState } from "react";
import { acceptQuote, submitQuote, type FormState } from "@/app/actions";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";

type T = Pick<Dictionary, "quotes" | "errors" | "booking" | "demo">;

function Message({ state, ok, t }: { state: FormState; ok: string; t: T }) {
  if (state.ok)
    return (
      <div className="success full" role="status">
        {ok}
        {state.demo && <p className="small" style={{ margin: "8px 0 0" }}>{t.demo.note}</p>}
      </div>
    );
  if (state.error)
    return (
      <div className="alert full" role="alert">
        {state.error === "invalid" ? t.booking.errors.invalid : state.error === "gone" ? t.quotes.gone : t.errors.generic}
      </div>
    );
  return null;
}

/** The provider's quote form on its invite page. */
export function QuoteOfferForm({
  lang,
  token,
  initial,
  t,
}: {
  lang: Locale;
  token: string;
  initial: { total?: number; dates?: string; message?: string | null } | null;
  t: T;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(submitQuote, {});
  const q = t.quotes;
  const v = (k: string, d?: string | number | null) => state.values?.[k] ?? (d == null ? undefined : String(d));
  const bad = (k: string) => state.fields?.includes(k) || undefined;
  return (
    <form className="form" action={action} noValidate style={{ maxWidth: 760 }}>
      <Message state={state} ok={q.sent} t={t} />
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="token" value={token} />
      <label className="field">
        {q.totalLabel}
        <input name="total" type="number" min={1} step="0.01" inputMode="decimal" defaultValue={v("total", initial?.total)} aria-invalid={bad("total")} />
      </label>
      <label className="field">
        {q.datesLabel}
        <input name="dates" defaultValue={v("dates", initial?.dates)} aria-invalid={bad("dates")} />
      </label>
      <label className="field full">
        {q.messageLabel}
        <textarea name="message" rows={4} defaultValue={v("message", initial?.message)} />
      </label>
      <div className="full">
        <button className="btn blue" type="submit" disabled={pending}>
          {initial ? q.update : q.send}
        </button>
      </div>
    </form>
  );
}

/** "Choose this quote" button on the customer's comparison page. */
export function AcceptQuote({ lang, token, quoteId, t }: { lang: Locale; token: string; quoteId: number; t: T }) {
  const [state, action, pending] = useActionState<FormState, FormData>(acceptQuote, {});
  if (state.ok && state.demo) return <p className="small mute">{t.demo.note}</p>;
  return (
    <form action={action}>
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="token" value={token} />
      <input type="hidden" name="quoteId" value={quoteId} />
      {state.error && <Message state={state} ok="" t={t} />}
      <button className="btn" type="submit" disabled={pending}>
        {t.quotes.choose}
      </button>
    </form>
  );
}
