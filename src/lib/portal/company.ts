import "server-only";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { pick, type Locale } from "@/i18n/config";
import { participantsOf } from "./provider";

/* Read queries for the company portal. Every function takes the company id of the viewer. */

export async function getCompany(companyId: number) {
  const [c] = await db.select().from(s.companies).where(eq(s.companies.id, companyId));
  return c;
}

export async function getEmployees(companyId: number) {
  return db.select().from(s.employees).where(eq(s.employees.companyId, companyId)).orderBy(asc(s.employees.fullName));
}

/** The company's bookings with session, course and provider, newest session first. */
export async function getCompanyBookings(lang: Locale, companyId: number) {
  const rows = await db
    .select({ b: s.bookings, date: s.sessions.startDate, offer: s.offers, course: s.courses, provider: s.providers })
    .from(s.bookings)
    .innerJoin(s.sessions, eq(s.bookings.sessionId, s.sessions.id))
    .innerJoin(s.offers, eq(s.sessions.offerId, s.offers.id))
    .innerJoin(s.courses, eq(s.offers.courseId, s.courses.id))
    .innerJoin(s.providers, eq(s.offers.providerId, s.providers.id))
    .where(eq(s.bookings.companyId, companyId))
    .orderBy(desc(s.sessions.startDate));
  const people = await participantsOf(rows.map((r) => r.b.id));
  return rows.map((r) => ({
    id: r.b.id,
    reference: r.b.reference,
    date: r.date,
    city: r.offer.city,
    courseSlug: r.course.slug,
    courseTitle: pick(r.course, "title", lang),
    certificate: pick(r.course, "certificate", lang),
    provider: r.provider.name,
    providerId: r.provider.id,
    seats: r.b.seats,
    unitPriceCents: r.b.unitPriceCents,
    vatRateBps: r.b.vatRateBps,
    status: r.b.status,
    paymentStatus: r.b.paymentStatus,
    participants: people.get(r.b.id) ?? [],
  }));
}

/**
 * Training history per employee: every confirmed booking where the employee took part,
 * newest first.
 */
export async function getTrainingHistory(lang: Locale, companyId: number) {
  const employees = await getEmployees(companyId);
  if (!employees.length) return [];
  const rows = await db
    .select({ employeeId: s.participants.employeeId, date: s.sessions.startDate, course: s.courses, provider: s.providers.name, status: s.bookings.status })
    .from(s.participants)
    .innerJoin(s.bookings, eq(s.participants.bookingId, s.bookings.id))
    .innerJoin(s.sessions, eq(s.bookings.sessionId, s.sessions.id))
    .innerJoin(s.offers, eq(s.sessions.offerId, s.offers.id))
    .innerJoin(s.courses, eq(s.offers.courseId, s.courses.id))
    .innerJoin(s.providers, eq(s.offers.providerId, s.providers.id))
    .where(and(eq(s.bookings.status, "confirmed"), inArray(s.participants.employeeId, employees.map((e) => e.id))))
    .orderBy(desc(s.sessions.startDate));
  return employees.map((e) => ({
    ...e,
    trainings: rows
      .filter((r) => r.employeeId === e.id)
      .map((r) => ({ date: r.date, courseTitle: pick(r.course, "title", lang), certificate: pick(r.course, "certificate", lang), provider: r.provider })),
  }));
}

export async function getCompanyQuoteRequests(companyId: number) {
  return db.select().from(s.quoteRequests).where(eq(s.quoteRequests.companyId, companyId)).orderBy(desc(s.quoteRequests.id));
}

export async function getInvoice(number: string) {
  const [i] = await db.select().from(s.invoices).where(eq(s.invoices.number, number));
  return i;
}
