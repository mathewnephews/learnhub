"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { FormState } from "@/app/actions";
import { requestLogin } from "@/app/portal-actions";
import type { Locale } from "@/i18n/config";

type T = { email: string; send: string; sent: string; testLink: string; invalid: string; generic: string };

export function LoginForm({ lang, t, presets = [] }: { lang: Locale; t: T; presets?: string[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(requestLogin, {});
  return (
    <form className="form" action={action} noValidate style={{ maxWidth: 520, gridTemplateColumns: "1fr" }}>
      <input type="hidden" name="lang" value={lang} />
      <label className="field">
        {t.email}
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          list={presets.length ? "demo-accounts" : undefined}
          defaultValue={state.values?.email}
          aria-invalid={state.fields?.includes("email") || undefined}
        />
      </label>
      {presets.length > 0 && (
        <datalist id="demo-accounts">
          {presets.map((p) => (
            <option key={p} value={p} />
          ))}
        </datalist>
      )}
      <div>
        <button className="btn blue" type="submit" disabled={pending}>
          {t.send}
        </button>
      </div>
      {state.ok && (
        <div className="success" role="status">
          {t.sent}
          {state.link && (
            <p style={{ margin: "10px 0 0" }}>
              {t.testLink} <Link href={state.link}>{state.link}</Link>
            </p>
          )}
        </div>
      )}
      {state.error && (
        <div className="alert" role="alert">
          {state.error === "invalid" ? t.invalid : t.generic}
        </div>
      )}
    </form>
  );
}
