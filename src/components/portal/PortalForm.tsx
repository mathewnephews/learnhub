"use client";

import { useActionState, useEffect, useRef, type ReactNode } from "react";
import type { FormState } from "@/app/actions";
import * as actions from "@/app/portal-actions";

export type PortalAction = Exclude<keyof typeof actions, "default">;

export type FormTexts = {
  saved: string;
  demoNote: string;
  errors: Record<"invalid" | "gone" | "generic" | "seats" | "file", string>;
};

/**
 * A form that runs one portal action and shows the result. Fields are passed as children,
 * so pages stay server components. Invalid fields get aria-invalid after a failed submit.
 */
export function PortalForm({
  action,
  texts,
  children,
  className = "form",
  okText,
  confirm,
  compact,
}: {
  action: PortalAction;
  texts: FormTexts;
  children: ReactNode;
  className?: string;
  /** Message after success; defaults to "Saved." */
  okText?: string;
  /** Asks the user to confirm before sending. */
  confirm?: string;
  /** Inline forms in tables: short messages, no full-width box. */
  compact?: boolean;
}) {
  const run = actions[action] as (prev: FormState, fd: FormData) => Promise<FormState>;
  const [state, formAction, pending] = useActionState<FormState, FormData>(run, {});
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const form = ref.current;
    if (!form) return;
    for (const el of form.querySelectorAll<HTMLElement>("[name]")) {
      const name = el.getAttribute("name")!;
      if (state.fields?.includes(name)) el.setAttribute("aria-invalid", "true");
      else el.removeAttribute("aria-invalid");
    }
    if (state.ok && state.reset && !state.demo) form.reset();
  }, [state]);

  const message = state.ok ? (
    <span className={compact ? "small ok-text" : "success full"} role="status">
      {state.demo ? texts.demoNote : (okText ?? texts.saved)}
    </span>
  ) : state.error ? (
    <span className={compact ? "small err-text" : "alert full"} role="alert">
      {texts.errors[state.error]}
    </span>
  ) : null;

  return (
    <form
      ref={ref}
      className={className}
      action={formAction}
      noValidate
      aria-busy={pending || undefined}
      onSubmit={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      {children}
      {message}
    </form>
  );
}
