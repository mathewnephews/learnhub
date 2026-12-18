import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { db, schema as s } from "@/db";

export type QuoteInfo = {
  id: number;
  provider: string;
  providerSlug: string;
  totalCents: number;
  dates: string;
  message: string | null;
  status: "open" | "accepted" | "declined";
};

export type QuoteRequestInfo = {
  token: string;
  topic: string;
  participants: number;
  period: string | null;
  postcode: string;
  language: "nl" | "fr" | "en";
  notes: string | null;
  companyName: string;
  status: "new" | "sent" | "accepted" | "closed";
  invited: number;
  quotes: QuoteInfo[];
};

/** A request with its quotes, for the customer's private page. Lowest price first. */
export async function getQuoteRequest(token: string): Promise<QuoteRequestInfo | undefined> {
  const [r] = await db.select().from(s.quoteRequests).where(eq(s.quoteRequests.token, token));
  if (!r) return undefined;
  const [invites, rows] = await Promise.all([
    db.select({ id: s.quoteInvites.id }).from(s.quoteInvites).where(eq(s.quoteInvites.requestId, r.id)),
    db
      .select({ q: s.quotes, provider: s.providers.name, slug: s.providers.slug })
      .from(s.quotes)
      .innerJoin(s.providers, eq(s.quotes.providerId, s.providers.id))
      .where(eq(s.quotes.requestId, r.id))
      .orderBy(asc(s.quotes.totalCents)),
  ]);
  return {
    token,
    topic: r.topic,
    participants: r.participants,
    period: r.period,
    postcode: r.postcode,
    language: r.language,
    notes: r.notes,
    companyName: r.companyName,
    status: r.status,
    invited: invites.length,
    quotes: rows.map(({ q, provider, slug }) => ({
      id: q.id,
      provider,
      providerSlug: slug,
      totalCents: q.totalCents,
      dates: q.dates,
      message: q.message,
      status: q.status,
    })),
  };
}

export type InviteInfo = {
  token: string;
  provider: string;
  request: Omit<QuoteRequestInfo, "token" | "quotes" | "invited">;
  /** The provider's own quote, if it already sent one. */
  quote: { totalCents: number; dates: string; message: string | null; status: QuoteInfo["status"] } | null;
};

/** What a provider sees through its invite link. The customer's e-mail stays hidden until a quote is accepted. */
export async function getInvite(token: string): Promise<InviteInfo | undefined> {
  const [row] = await db
    .select({ invite: s.quoteInvites, request: s.quoteRequests, provider: s.providers.name })
    .from(s.quoteInvites)
    .innerJoin(s.quoteRequests, eq(s.quoteInvites.requestId, s.quoteRequests.id))
    .innerJoin(s.providers, eq(s.quoteInvites.providerId, s.providers.id))
    .where(eq(s.quoteInvites.token, token));
  if (!row) return undefined;
  const [q] = await db
    .select()
    .from(s.quotes)
    .where(and(eq(s.quotes.requestId, row.request.id), eq(s.quotes.providerId, row.invite.providerId)));
  const r = row.request;
  return {
    token,
    provider: row.provider,
    request: {
      topic: r.topic,
      participants: r.participants,
      period: r.period,
      postcode: r.postcode,
      language: r.language,
      notes: r.notes,
      companyName: r.companyName,
      status: r.status,
    },
    quote: q ? { totalCents: q.totalCents, dates: q.dates, message: q.message, status: q.status } : null,
  };
}

/** Example data for the static demo, which has no server to store requests. */
export function demoQuoteRequest(): QuoteRequestInfo {
  return {
    token: "demo",
    topic: "VCA Basis",
    participants: 8,
    period: "maart 2027",
    postcode: "3500",
    language: "nl",
    notes: null,
    companyName: "Voorbeeld NV",
    status: "sent",
    invited: 3,
    quotes: [
      { id: 1, provider: "Opleider A (voorbeeld)", providerSlug: "", totalCents: 168000, dates: "16 en 17 maart 2027", message: "Inclusief examen en cursusmateriaal.", status: "open" },
      { id: 2, provider: "Opleider B (voorbeeld)", providerSlug: "", totalCents: 184000, dates: "Week van 22 maart 2027", message: "Lesgever spreekt Nederlands en Frans.", status: "open" },
    ],
  };
}

export function demoInvite(): InviteInfo {
  const r = demoQuoteRequest();
  const request = {
    topic: r.topic, participants: r.participants, period: r.period, postcode: r.postcode,
    language: r.language, notes: r.notes, companyName: r.companyName, status: r.status,
  };
  return { token: "demo", provider: "Opleider A (voorbeeld)", request, quote: null };
}
