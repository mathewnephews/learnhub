"use client";

import Link from "next/link";
import { useActionState } from "react";
import { createProviderApplication, createQuoteRequest, type FormState } from "@/app/actions";
import type { Country } from "@/db/schema";
import type { Locale } from "@/i18n/config";
import { activeCountries } from "@/lib/markets";
import type { Dictionary } from "@/i18n/dictionaries";

const has = (s: FormState, f: string) => s.fields?.includes(f) || undefined;
const val = (s: FormState, f: string) => s.values?.[f];

function Status({ state, ok, t }: { state: FormState; ok: string; t: Dictionary["errors"] & { invalid: string; demo: string } }) {
  if (state.ok)
    return (
      <div className="success full" role="status">
        {ok}
        {state.demo && <p className="small" style={{ margin: "8px 0 0" }}>{t.demo}</p>}
      </div>
    );
  if (state.error) return <div className="alert full" role="alert">{state.error === "invalid" ? t.invalid : t.generic}</div>;
  return null;
}

export function QuoteForm({
  lang,
  topics,
  t,
}: {
  lang: Locale;
  topics: string[];
  t: Pick<Dictionary, "inCompany" | "common" | "errors" | "booking" | "demo" | "quotes">;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(createQuoteRequest, {});
  const i = t.inCompany;
  if (state.ok)
    return (
      <div style={{ maxWidth: 760, display: "grid", gap: 14 }}>
        <Status state={state} ok={i.sent} t={{ ...t.errors, invalid: t.booking.errors.invalid, demo: t.demo.note }} />
        {state.link && (
          <Link className="btn blue" href={state.link} style={{ justifySelf: "start" }}>
            {t.quotes.follow}
          </Link>
        )}
      </div>
    );
  return (
    <form className="form" action={action} noValidate style={{ maxWidth: 760 }}>
      <input type="hidden" name="lang" value={lang} />
      <Status state={state} ok={i.sent} t={{ ...t.errors, invalid: t.booking.errors.invalid, demo: t.demo.note }} />
      <label className="field full">
        {i.topic}
        <select name="topic" defaultValue={val(state, "topic")} aria-invalid={has(state, "topic")}>
          {topics.map((x) => (
            <option key={x}>{x}</option>
          ))}
          <option>{i.other}</option>
        </select>
      </label>
      <label className="field">
        {i.count}
        <input name="participants" type="number" min={1} defaultValue={val(state, "participants") ?? 8} aria-invalid={has(state, "participants")} />
      </label>
      <label className="field">
        {i.period}
        <input name="period" defaultValue={val(state, "period")} placeholder={i.periodPlaceholder} />
      </label>
      <label className="field">
        {i.postcode}
        <input name="postcode" defaultValue={val(state, "postcode")} autoComplete="postal-code" aria-invalid={has(state, "postcode")} />
      </label>
      <CountryField label={i.country} value={val(state, "country")} names={t.common.countries} />
      <label className="field">
        {i.language}
        <select name="language" defaultValue={val(state, "language") ?? lang}>
          {(["nl", "fr", "en"] as const).map((l) => (
            <option key={l} value={l}>{t.common.languages[l]}</option>
          ))}
        </select>
      </label>
      <label className="field full">
        {i.notes}
        <textarea name="notes" defaultValue={val(state, "notes")} rows={4} />
      </label>
      <label className="field">
        {i.company}
        <input name="companyName" defaultValue={val(state, "companyName")} autoComplete="organization" aria-invalid={has(state, "companyName")} />
      </label>
      <label className="field">
        {i.email}
        <input name="email" defaultValue={val(state, "email")} type="email" autoComplete="email" aria-invalid={has(state, "email")} />
      </label>
      <div className="full">
        <button className="btn blue" type="submit" disabled={pending}>{i.send}</button>
      </div>
    </form>
  );
}

export function PartnerForm({ t }: { t: Pick<Dictionary, "partner" | "common" | "errors" | "booking" | "demo"> }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createProviderApplication, {});
  const p = t.partner;
  const errs = { ...t.errors, invalid: t.booking.errors.invalid, demo: t.demo.note };
  if (state.ok) return <Status state={state} ok={p.sent} t={errs} />;
  return (
    <form className="form" action={action} noValidate style={{ maxWidth: 760 }}>
      <Status state={state} ok={p.sent} t={errs} />
      <label className="field">
        {p.organisation}
        <input name="organisation" defaultValue={val(state, "organisation")} autoComplete="organization" aria-invalid={has(state, "organisation")} />
      </label>
      <label className="field">
        {p.website}
        <input name="website" defaultValue={val(state, "website")} type="url" placeholder="https://" aria-invalid={has(state, "website")} />
      </label>
      <label className="field">
        {p.contact}
        <input name="contactName" defaultValue={val(state, "contactName")} autoComplete="name" aria-invalid={has(state, "contactName")} />
      </label>
      <label className="field">
        {p.email}
        <input name="email" defaultValue={val(state, "email")} type="email" autoComplete="email" aria-invalid={has(state, "email")} />
      </label>
      <CountryField label={p.country} value={val(state, "country")} names={t.common.countries} />
      <label className="field">
        {p.courseCount}
        <input name="courseCount" defaultValue={val(state, "courseCount")} type="number" min={0} aria-invalid={has(state, "courseCount")} />
      </label>
      <label className="field full">
        {p.topics}
        <input name="topics" defaultValue={val(state, "topics")} placeholder={p.topicsPlaceholder} />
      </label>
      <label className="field full">
        {p.recognitions}
        <input name="recognitions" defaultValue={val(state, "recognitions")} placeholder={p.recognitionsPlaceholder} />
      </label>
      <div className="full">
        <button className="btn blue" type="submit" disabled={pending}>{p.send}</button>
      </div>
      <p className="full small mute">{p.note}</p>
    </form>
  );
}

/** Country picker, or a hidden field while the site is open in one country only. */
function CountryField({ label, value, names }: { label: string; value?: string; names: Record<Country, string> }) {
  if (activeCountries.length === 1) return <input type="hidden" name="country" value={activeCountries[0]} />;
  return (
    <label className="field">
      {label}
      <select name="country" defaultValue={value ?? activeCountries[0]}>
        {activeCountries.map((c) => (
          <option key={c} value={c}>{names[c]}</option>
        ))}
      </select>
    </label>
  );
}
