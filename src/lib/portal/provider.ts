import "server-only";
import { and, asc, desc, eq, gte, inArray, lt, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { pick, type Locale } from "@/i18n/config";
import { todayIso } from "@/i18n/format";
import { share } from "@/lib/money";
import { col } from "./sql";

/* Read queries for the provider portal. Every function takes the provider id of the viewer. */

export async function getProviderAccount(providerId: number) {
  const [p] = await db.select().from(s.providers).where(eq(s.providers.id, providerId));
  return p;
}

/** The provider's offers, grouped by course, with the number of upcoming sessions. */
export async function getProviderOffers(lang: Locale, providerId: number) {
  const today = todayIso();
  const rows = await db
    .select({
      offer: s.offers,
      course: s.courses,
      upcoming: sql<number>`(select count(*) from ${s.sessions} where ${col(s.sessions.offerId)} = ${col(s.offers.id)} and ${col(s.sessions.startDate)} >= ${today})`,
    })
    .from(s.offers)
    .innerJoin(s.courses, eq(s.offers.courseId, s.courses.id))
    .where(eq(s.offers.providerId, providerId))
    .orderBy(asc(s.courses.titleNl), asc(s.offers.city));
  return rows.map((r) => ({
    ...r.offer,
    courseId: r.course.id,
    courseSlug: r.course.slug,
    courseTitle: pick(r.course, "title", lang),
    upcoming: r.upcoming,
  }));
}

export async function getAllCourses(lang: Locale) {
  const rows = await db.select().from(s.courses).orderBy(asc(s.courses.titleNl));
  return rows.map((c) => ({ id: c.id, title: pick(c, "title", lang), categoryId: c.categoryId }));
}

/** Sessions of the provider from a date on (default today), with their course and offer. */
export async function getProviderAgenda(lang: Locale, providerId: number, opts: { from?: string; past?: boolean } = {}) {
  const from = opts.from ?? todayIso();
  const rows = await db
    .select({ session: s.sessions, offer: s.offers, course: s.courses })
    .from(s.sessions)
    .innerJoin(s.offers, eq(s.sessions.offerId, s.offers.id))
    .innerJoin(s.courses, eq(s.offers.courseId, s.courses.id))
    .where(and(eq(s.offers.providerId, providerId), opts.past ? lt(s.sessions.startDate, from) : gte(s.sessions.startDate, from)))
    .orderBy(opts.past ? desc(s.sessions.startDate) : asc(s.sessions.startDate));
  return rows.map((r) => ({
    id: r.session.id,
    date: r.session.startDate,
    seatsTotal: r.session.seatsTotal,
    seatsTaken: r.session.seatsTaken,
    offerId: r.offer.id,
    city: r.offer.city,
    format: r.offer.format,
    language: r.offer.language,
    courseTitle: pick(r.course, "title", lang),
  }));
}

export type ProviderBooking = Awaited<ReturnType<typeof getProviderBookings>>[number];

/** Bookings on the provider's sessions, newest session first, with participants. */
export async function getProviderBookings(lang: Locale, providerId: number) {
  const rows = await db
    .select({ booking: s.bookings, session: s.sessions, offer: s.offers, course: s.courses, providerRate: s.providers.commissionBps })
    .from(s.bookings)
    .innerJoin(s.sessions, eq(s.bookings.sessionId, s.sessions.id))
    .innerJoin(s.offers, eq(s.sessions.offerId, s.offers.id))
    .innerJoin(s.courses, eq(s.offers.courseId, s.courses.id))
    .innerJoin(s.providers, eq(s.offers.providerId, s.providers.id))
    .where(eq(s.offers.providerId, providerId))
    .orderBy(desc(s.sessions.startDate), desc(s.bookings.id));
  const people = await participantsOf(rows.map((r) => r.booking.id));
  return rows.map((r) => {
    const b = r.booking;
    const gross = b.unitPriceCents === null ? null : b.unitPriceCents * b.seats;
    const bps = b.commissionBps ?? r.providerRate;
    return {
      id: b.id,
      reference: b.reference,
      date: r.session.startDate,
      city: r.offer.city,
      courseTitle: pick(r.course, "title", lang),
      companyName: b.companyName,
      contactName: b.contactName,
      email: b.email,
      phone: b.phone,
      seats: b.seats,
      unitPriceCents: b.unitPriceCents,
      grossCents: gross,
      commissionBps: bps,
      commissionCents: gross === null ? null : share(gross, bps),
      status: b.status,
      paymentStatus: b.paymentStatus,
      createdAt: b.createdAt,
      participants: people.get(b.id) ?? [],
    };
  });
}

export async function participantsOf(bookingIds: number[]) {
  const map = new Map<number, string[]>();
  if (!bookingIds.length) return map;
  const rows = await db
    .select({ bookingId: s.participants.bookingId, name: s.participants.fullName })
    .from(s.participants)
    .where(inArray(s.participants.bookingId, bookingIds))
    .orderBy(asc(s.participants.id));
  for (const r of rows) map.set(r.bookingId, [...(map.get(r.bookingId) ?? []), r.name]);
  return map;
}

/** In-company requests the provider was invited to, with its own quote if any. */
export async function getProviderQuotes(providerId: number) {
  const rows = await db
    .select({ invite: s.quoteInvites, request: s.quoteRequests, quote: s.quotes })
    .from(s.quoteInvites)
    .innerJoin(s.quoteRequests, eq(s.quoteInvites.requestId, s.quoteRequests.id))
    .leftJoin(s.quotes, and(eq(s.quotes.requestId, s.quoteRequests.id), eq(s.quotes.providerId, providerId)))
    .where(eq(s.quoteInvites.providerId, providerId))
    .orderBy(desc(s.quoteRequests.id));
  return rows.map((r) => ({
    token: r.invite.token,
    topic: r.request.topic,
    participants: r.request.participants,
    postcode: r.request.postcode,
    period: r.request.period,
    companyName: r.request.companyName,
    requestStatus: r.request.status,
    createdAt: r.request.createdAt,
    quote: r.quote && { totalCents: r.quote.totalCents, status: r.quote.status, commissionBps: r.quote.commissionBps },
  }));
}

export async function getProviderDocuments(providerId: number) {
  return db.select().from(s.providerDocuments).where(eq(s.providerDocuments.providerId, providerId)).orderBy(desc(s.providerDocuments.id));
}

export type StatementLine = { month: string; kind: "open" | "inCompany"; grossCents: number; commissionCents: number; count: number };

/**
 * Monthly commission statement: confirmed bookings with a price, by month of the session, and
 * accepted in-company quotes, by month of the quote. Payout = gross minus commission.
 */
export async function getCommissionStatement(providerId?: number): Promise<(StatementLine & { providerId: number })[]> {
  const bookingRows = await db
    .select({
      providerId: s.offers.providerId,
      month: sql<string>`substr(${col(s.sessions.startDate)}, 1, 7)`,
      seats: s.bookings.seats,
      unit: s.bookings.unitPriceCents,
      bps: sql<number>`coalesce(${col(s.bookings.commissionBps)}, ${col(s.providers.commissionBps)})`,
    })
    .from(s.bookings)
    .innerJoin(s.sessions, eq(s.bookings.sessionId, s.sessions.id))
    .innerJoin(s.offers, eq(s.sessions.offerId, s.offers.id))
    .innerJoin(s.providers, eq(s.offers.providerId, s.providers.id))
    .where(
      and(
        eq(s.bookings.status, "confirmed"),
        sql`${col(s.bookings.unitPriceCents)} is not null`,
        providerId === undefined ? undefined : eq(s.offers.providerId, providerId),
      ),
    );
  const quoteRows = await db
    .select({
      providerId: s.quotes.providerId,
      month: sql<string>`substr(${col(s.quotes.createdAt)}, 1, 7)`,
      total: s.quotes.totalCents,
      bps: sql<number>`coalesce(${col(s.quotes.commissionBps)}, ${col(s.providers.inCompanyCommissionBps)})`,
    })
    .from(s.quotes)
    .innerJoin(s.providers, eq(s.quotes.providerId, s.providers.id))
    .where(and(eq(s.quotes.status, "accepted"), providerId === undefined ? undefined : eq(s.quotes.providerId, providerId)));

  const lines = new Map<string, StatementLine & { providerId: number }>();
  const add = (pid: number, month: string, kind: StatementLine["kind"], gross: number, bps: number) => {
    const key = `${pid}|${month}|${kind}`;
    const l = lines.get(key) ?? { providerId: pid, month, kind, grossCents: 0, commissionCents: 0, count: 0 };
    l.grossCents += gross;
    l.commissionCents += share(gross, bps);
    l.count++;
    lines.set(key, l);
  };
  for (const r of bookingRows) add(r.providerId, r.month, "open", (r.unit ?? 0) * r.seats, r.bps);
  for (const r of quoteRows) add(r.providerId, r.month, "inCompany", r.total, r.bps);
  return [...lines.values()].sort((a, b) => b.month.localeCompare(a.month) || a.kind.localeCompare(b.kind));
}

/** Numbers for the provider's start page. */
export async function getProviderSummary(providerId: number) {
  const today = todayIso();
  const [row] = await db
    .select({
      offers: sql<number>`(select count(*) from ${s.offers} where ${col(s.offers.providerId)} = ${providerId} and ${col(s.offers.active)} = 1)`,
      sessions: sql<number>`(select count(*) from ${s.sessions} join ${s.offers} on ${col(s.sessions.offerId)} = ${col(s.offers.id)} where ${col(s.offers.providerId)} = ${providerId} and ${col(s.sessions.startDate)} >= ${today})`,
      seatsFree: sql<number>`(select coalesce(sum(${col(s.sessions.seatsTotal)} - ${col(s.sessions.seatsTaken)}), 0) from ${s.sessions} join ${s.offers} on ${col(s.sessions.offerId)} = ${col(s.offers.id)} where ${col(s.offers.providerId)} = ${providerId} and ${col(s.sessions.startDate)} >= ${today})`,
      bookings: sql<number>`(select count(*) from ${s.bookings} join ${s.sessions} on ${col(s.bookings.sessionId)} = ${col(s.sessions.id)} join ${s.offers} on ${col(s.sessions.offerId)} = ${col(s.offers.id)} where ${col(s.offers.providerId)} = ${providerId} and ${col(s.sessions.startDate)} >= ${today} and ${col(s.bookings.status)} = 'confirmed')`,
      priceMissing: sql<number>`(select count(*) from ${s.bookings} join ${s.sessions} on ${col(s.bookings.sessionId)} = ${col(s.sessions.id)} join ${s.offers} on ${col(s.sessions.offerId)} = ${col(s.offers.id)} where ${col(s.offers.providerId)} = ${providerId} and ${col(s.bookings.unitPriceCents)} is null and ${col(s.bookings.status)} = 'confirmed')`,
      openQuotes: sql<number>`(select count(*) from ${s.quoteInvites} join ${s.quoteRequests} on ${col(s.quoteInvites.requestId)} = ${col(s.quoteRequests.id)} where ${col(s.quoteInvites.providerId)} = ${providerId} and ${col(s.quoteRequests.status)} = 'sent' and not exists (select 1 from ${s.quotes} where ${col(s.quotes.requestId)} = ${col(s.quoteRequests.id)} and ${col(s.quotes.providerId)} = ${providerId}))`,
    })
    .from(sql`(select 1)`);
  return row;
}
