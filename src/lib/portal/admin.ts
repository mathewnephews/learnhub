import "server-only";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { pick, type Locale } from "@/i18n/config";
import { todayIso } from "@/i18n/format";
import { share } from "@/lib/money";
import { col } from "./sql";
import { participantsOf } from "./provider";

/* Read queries for the Upwise admin portal (MCL Opleidingen staff). */

export async function getAdminSummary() {
  const month = todayIso().slice(0, 7);
  const [row] = await db
    .select({
      applications: sql<number>`(select count(*) from ${s.providerApplications} where ${col(s.providerApplications.status)} = 'new')`,
      documents: sql<number>`(select count(*) from ${s.providerDocuments} where ${col(s.providerDocuments.status)} = 'pending')`,
      complaints: sql<number>`(select count(*) from ${s.complaints} where ${col(s.complaints.status)} != 'resolved')`,
      providers: sql<number>`(select count(*) from ${s.providers} where ${col(s.providers.verified)} = 1)`,
      companies: sql<number>`(select count(*) from ${s.companies})`,
      bookingsMonth: sql<number>`(select count(*) from ${s.bookings} where substr(${col(s.bookings.createdAt)}, 1, 7) = ${month} and ${col(s.bookings.status)} = 'confirmed')`,
      openInvoices: sql<number>`(select count(*) from ${s.invoices} where ${col(s.invoices.status)} = 'open')`,
      toInvoice: sql<number>`(select count(*) from ${s.bookings} where ${col(s.bookings.status)} = 'confirmed' and ${col(s.bookings.unitPriceCents)} is not null and not exists (select 1 from ${s.invoices} where ${col(s.invoices.bookingId)} = ${col(s.bookings.id)} and ${col(s.invoices.status)} != 'cancelled'))`,
    })
    .from(sql`(select 1)`);
  return row;
}

export async function getApplications() {
  return db.select().from(s.providerApplications).orderBy(desc(s.providerApplications.id));
}

export async function getAdminProviders() {
  const rows = await db
    .select({
      p: s.providers,
      offers: sql<number>`(select count(*) from ${s.offers} where ${col(s.offers.providerId)} = ${col(s.providers.id)} and ${col(s.offers.active)} = 1)`,
      docsPending: sql<number>`(select count(*) from ${s.providerDocuments} where ${col(s.providerDocuments.providerId)} = ${col(s.providers.id)} and ${col(s.providerDocuments.status)} = 'pending')`,
      docsApproved: sql<number>`(select count(*) from ${s.providerDocuments} where ${col(s.providerDocuments.providerId)} = ${col(s.providers.id)} and ${col(s.providerDocuments.status)} = 'approved')`,
      users: sql<number>`(select count(*) from ${s.users} where ${col(s.users.providerId)} = ${col(s.providers.id)})`,
    })
    .from(s.providers)
    .orderBy(asc(s.providers.name));
  return rows.map((r) => ({ ...r.p, offers: r.offers, docsPending: r.docsPending, docsApproved: r.docsApproved, users: r.users }));
}

export async function getAllDocuments() {
  return db
    .select({ d: s.providerDocuments, provider: s.providers.name })
    .from(s.providerDocuments)
    .innerJoin(s.providers, eq(s.providerDocuments.providerId, s.providers.id))
    .orderBy(sql`${col(s.providerDocuments.status)} = 'pending' desc`, desc(s.providerDocuments.id));
}

/** All bookings, newest first, with provider, commission and invoice. */
export async function getAdminBookings(lang: Locale) {
  const rows = await db
    .select({
      b: s.bookings,
      date: s.sessions.startDate,
      city: s.offers.city,
      course: s.courses,
      provider: s.providers.name,
      providerRate: s.providers.commissionBps,
      invoice: s.invoices.number,
      invoiceStatus: s.invoices.status,
    })
    .from(s.bookings)
    .innerJoin(s.sessions, eq(s.bookings.sessionId, s.sessions.id))
    .innerJoin(s.offers, eq(s.sessions.offerId, s.offers.id))
    .innerJoin(s.courses, eq(s.offers.courseId, s.courses.id))
    .innerJoin(s.providers, eq(s.offers.providerId, s.providers.id))
    .leftJoin(s.invoices, and(eq(s.invoices.bookingId, s.bookings.id), sql`${col(s.invoices.status)} != 'cancelled'`))
    .orderBy(desc(s.bookings.id));
  const people = await participantsOf(rows.map((r) => r.b.id));
  return rows.map((r) => {
    const gross = r.b.unitPriceCents === null ? null : r.b.unitPriceCents * r.b.seats;
    const bps = r.b.commissionBps ?? r.providerRate;
    return {
      ...r.b,
      date: r.date,
      city: r.city,
      courseTitle: pick(r.course, "title", lang),
      provider: r.provider,
      grossCents: gross,
      commissionBps: bps,
      commissionCents: gross === null ? null : share(gross, bps),
      invoice: r.invoice,
      invoiceStatus: r.invoiceStatus,
      participants: people.get(r.b.id) ?? [],
    };
  });
}

/** Accepted in-company quotes, for invoicing. */
export async function getAcceptedQuotes() {
  return db
    .select({
      q: s.quotes,
      provider: s.providers.name,
      request: s.quoteRequests,
      invoice: s.invoices.number,
    })
    .from(s.quotes)
    .innerJoin(s.providers, eq(s.quotes.providerId, s.providers.id))
    .innerJoin(s.quoteRequests, eq(s.quotes.requestId, s.quoteRequests.id))
    .leftJoin(s.invoices, and(eq(s.invoices.quoteId, s.quotes.id), sql`${col(s.invoices.status)} != 'cancelled'`))
    .where(eq(s.quotes.status, "accepted"))
    .orderBy(desc(s.quotes.id));
}

export async function getInvoices(companyId?: number) {
  return db
    .select()
    .from(s.invoices)
    .where(companyId === undefined ? undefined : eq(s.invoices.companyId, companyId))
    .orderBy(desc(s.invoices.number));
}

export async function getComplaints(companyId?: number) {
  return db
    .select({ c: s.complaints, provider: s.providers.name, company: s.companies.name, reference: s.bookings.reference })
    .from(s.complaints)
    .leftJoin(s.providers, eq(s.complaints.providerId, s.providers.id))
    .leftJoin(s.companies, eq(s.complaints.companyId, s.companies.id))
    .leftJoin(s.bookings, eq(s.complaints.bookingId, s.bookings.id))
    .where(companyId === undefined ? undefined : eq(s.complaints.companyId, companyId))
    .orderBy(sql`${col(s.complaints.status)} = 'resolved'`, desc(s.complaints.id));
}

export async function getEmails(limit = 100) {
  return db.select().from(s.emails).orderBy(desc(s.emails.id)).limit(limit);
}

export async function getProviderNames() {
  const rows = await db.select({ id: s.providers.id, name: s.providers.name }).from(s.providers);
  return new Map(rows.map((r) => [r.id, r.name]));
}

export async function getUsers() {
  return db
    .select({ u: s.users, provider: s.providers.name, company: s.companies.name })
    .from(s.users)
    .leftJoin(s.providers, eq(s.users.providerId, s.providers.id))
    .leftJoin(s.companies, eq(s.users.companyId, s.companies.id))
    .orderBy(asc(s.users.role), asc(s.users.email));
}

export async function getCompanies() {
  return db.select().from(s.companies).orderBy(asc(s.companies.name));
}
