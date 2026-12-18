/**
 * Stand-ins for the server actions in `src/app/actions.ts`, used by the static demo build
 * (`npm run build:demo`), which has no server. They accept the form and save nothing.
 * next.config.ts points `@/app/actions` here when STATIC_DEMO is set.
 */
import type { FormState } from "@/app/actions";

const required = (fd: FormData, names: string[]): FormState | undefined => {
  const missing = names.filter((n) => !String(fd.get(n) ?? "").trim());
  return missing.length ? { error: "invalid", fields: missing, values: Object.fromEntries([...fd.entries()].map(([k, v]) => [k, String(v)])) } : undefined;
};

export async function createBooking(_prev: FormState, fd: FormData): Promise<FormState> {
  const names = fd.getAll("participant").map(String);
  const missing = required(fd, ["companyName", "contactName", "email", "terms"]);
  if (missing) return missing;
  if (names.some((n) => !n.trim())) return { error: "invalid", fields: names.map((n, i) => (n.trim() ? "" : `participants.${i}`)) };
  return { ok: true, demo: true };
}

export async function createQuoteRequest(_prev: FormState, fd: FormData): Promise<FormState> {
  // The demo shows an example of the quote comparison instead of a real request.
  const lang = String(fd.get("lang") ?? "nl");
  return required(fd, ["postcode", "companyName", "email"]) ?? { ok: true, demo: true, link: `/${lang}/quotes/demo` };
}

export async function createProviderApplication(_prev: FormState, fd: FormData): Promise<FormState> {
  return required(fd, ["organisation", "contactName", "email"]) ?? { ok: true, demo: true };
}

export async function submitQuote(_prev: FormState, fd: FormData): Promise<FormState> {
  return required(fd, ["total", "dates"]) ?? { ok: true, demo: true };
}

export async function acceptQuote(): Promise<FormState> {
  return { ok: true, demo: true };
}

export async function simulatePayment(): Promise<void> {}
