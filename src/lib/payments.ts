import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import type { Locale } from "@/i18n/config";
import { siteUrl } from "./mail";

/*
 * Online payment for open courses with a price. With MOLLIE_API_KEY set, payments go
 * through Mollie (use a test_ key until launch). Without it the site runs in test mode:
 * the customer gets a simulated checkout page instead, and no money moves.
 */

const apiKey = () => process.env.MOLLIE_API_KEY;
export const isTestPayment = (id: string | null) => !!id?.startsWith("test_");

export async function startPayment(p: { reference: string; amountCents: number; description: string; lang: Locale }) {
  const key = apiKey();
  if (!key) return { id: `test_${p.reference}`, checkoutUrl: `/${p.lang}/bookings/${p.reference}/pay` };
  const res = await fetch("https://api.mollie.com/v2/payments", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      amount: { currency: "EUR", value: (p.amountCents / 100).toFixed(2) },
      description: p.description,
      redirectUrl: siteUrl(`/${p.lang}/bookings/${p.reference}`),
      webhookUrl: siteUrl("/api/payments/webhook"),
      locale: { nl: "nl_BE", fr: "fr_BE", en: "en_US" }[p.lang],
      metadata: { reference: p.reference },
    }),
  });
  if (!res.ok) throw new Error(`Mollie ${res.status}: ${await res.text()}`);
  const body = (await res.json()) as { id: string; _links: { checkout: { href: string } } };
  return { id: body.id, checkoutUrl: body._links.checkout.href };
}

/** Asks Mollie for a payment's state, mapped to our three outcomes. */
export async function fetchPaymentStatus(id: string): Promise<"open" | "paid" | "failed"> {
  const res = await fetch(`https://api.mollie.com/v2/payments/${encodeURIComponent(id)}`, {
    headers: { Authorization: `Bearer ${apiKey()}` },
  });
  if (!res.ok) throw new Error(`Mollie ${res.status}`);
  const { status } = (await res.json()) as { status: string };
  if (status === "paid" || status === "authorized") return "paid";
  if (status === "failed" || status === "canceled" || status === "expired") return "failed";
  return "open";
}

/**
 * Records a payment's outcome on its booking. A failed payment cancels the booking and
 * gives its seats back. Only open payments change, so repeated webhooks are harmless.
 */
export async function settlePayment(paymentId: string, outcome: "paid" | "failed") {
  await db.transaction(async (tx) => {
    const [b] = await tx
      .update(s.bookings)
      .set(outcome === "paid" ? { paymentStatus: "paid" } : { paymentStatus: "failed", status: "cancelled" })
      .where(and(eq(s.bookings.paymentId, paymentId), eq(s.bookings.paymentStatus, "open")))
      .returning({ sessionId: s.bookings.sessionId, seats: s.bookings.seats });
    if (b && outcome === "failed") {
      await tx
        .update(s.sessions)
        .set({ seatsTaken: sql`max(0, ${s.sessions.seatsTaken} - ${b.seats})` })
        .where(eq(s.sessions.id, b.sessionId));
    }
  });
}
