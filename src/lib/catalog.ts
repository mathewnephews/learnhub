import "server-only";
import { and, asc, eq, gte, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { pick, type Locale } from "@/i18n/config";
import { todayIso } from "@/i18n/format";
import type { Country, CourseFormat, TeachLanguage } from "@/db/schema";

export type Category = { id: string; icon: string; name: string; desc: string };

export async function getCategories(lang: Locale): Promise<Category[]> {
  const rows = await db.select().from(s.categories).orderBy(asc(s.categories.sortOrder));
  return rows.map((r) => ({ id: r.id, icon: r.icon, name: pick(r, "name", lang), desc: pick(r, "desc", lang) }));
}

export type SessionInfo = { id: number; date: string; seatsLeft: number; seatsTotal: number };
export type OfferInfo = {
  id: number;
  provider: string;
  city: string | null;
  country: Country;
  format: CourseFormat;
  language: TeachLanguage;
  priceCents: number;
  sessions: SessionInfo[];
};
export type CourseInfo = {
  id: number;
  slug: string;
  categoryId: string;
  title: string;
  summary: string;
  duration: string;
  certificate: string;
  offers: OfferInfo[];
};

/** Loads every active offer with its upcoming sessions, grouped per course. */
async function loadCatalog(lang: Locale, courseSlug?: string): Promise<CourseInfo[]> {
  const today = todayIso();
  const rows = await db
    .select({ course: s.courses, offer: s.offers, provider: s.providers.name, session: s.sessions })
    .from(s.offers)
    .innerJoin(s.courses, eq(s.offers.courseId, s.courses.id))
    .innerJoin(s.providers, eq(s.offers.providerId, s.providers.id))
    .leftJoin(s.sessions, and(eq(s.sessions.offerId, s.offers.id), gte(s.sessions.startDate, today)))
    .where(
      and(
        eq(s.offers.active, true),
        eq(s.providers.verified, true),
        courseSlug ? eq(s.courses.slug, courseSlug) : undefined,
      ),
    )
    .orderBy(asc(s.offers.priceCents), asc(s.sessions.startDate));

  const courses = new Map<number, CourseInfo>();
  const offers = new Map<number, OfferInfo>();
  for (const r of rows) {
    let c = courses.get(r.course.id);
    if (!c) {
      c = {
        id: r.course.id,
        slug: r.course.slug,
        categoryId: r.course.categoryId,
        title: pick(r.course, "title", lang),
        summary: pick(r.course, "summary", lang),
        duration: pick(r.course, "duration", lang),
        certificate: pick(r.course, "certificate", lang),
        offers: [],
      };
      courses.set(c.id, c);
    }
    let o = offers.get(r.offer.id);
    if (!o) {
      o = {
        id: r.offer.id,
        provider: r.provider,
        city: r.offer.city,
        country: r.offer.country,
        format: r.offer.format,
        language: r.offer.language,
        priceCents: r.offer.priceCents,
        sessions: [],
      };
      offers.set(o.id, o);
      c.offers.push(o);
    }
    if (r.session) {
      o.sessions.push({
        id: r.session.id,
        date: r.session.startDate,
        seatsTotal: r.session.seatsTotal,
        seatsLeft: r.session.seatsTotal - r.session.seatsTaken,
      });
    }
  }
  return [...courses.values()];
}

export const nextDate = (o: OfferInfo[]) =>
  o.flatMap((x) => x.sessions.filter((s) => s.seatsLeft > 0).map((s) => s.date)).sort()[0] as string | undefined;
export const minPrice = (o: OfferInfo[]) => Math.min(...o.map((x) => x.priceCents));

export type SearchFilters = {
  q?: string;
  category?: string;
  country?: Country;
  city?: string;
  format?: CourseFormat;
  language?: TeachLanguage;
  maxEur?: number;
  from?: string;
  sort?: "date" | "price" | "name";
};

/** Courses that have at least one offer matching the filters; only matching offers are kept. */
export async function searchCourses(lang: Locale, f: SearchFilters): Promise<CourseInfo[]> {
  const all = await loadCatalog(lang);
  const q = f.q?.trim().toLowerCase();
  const offerOk = (o: OfferInfo) =>
    (!f.country || o.country === f.country) &&
    (!f.city || (f.city === "online" ? o.city === null : o.city === f.city)) &&
    (!f.format || o.format === f.format) &&
    (!f.language || o.language === f.language) &&
    (!f.maxEur || o.priceCents <= f.maxEur * 100) &&
    (!f.from || o.sessions.some((x) => x.date >= f.from!));

  const list = all
    .filter((c) => !f.category || c.categoryId === f.category)
    .filter((c) => !q || `${c.title} ${c.summary}`.toLowerCase().includes(q))
    .map((c) => ({ ...c, offers: c.offers.filter(offerOk) }))
    .filter((c) => c.offers.length > 0);

  const sort = f.sort ?? "date";
  list.sort((a, b) =>
    sort === "price"
      ? minPrice(a.offers) - minPrice(b.offers)
      : sort === "name"
        ? a.title.localeCompare(b.title)
        : (nextDate(a.offers) ?? "9999").localeCompare(nextDate(b.offers) ?? "9999"),
  );
  return list;
}

export async function getCourse(lang: Locale, slug: string) {
  const [c] = await loadCatalog(lang, slug);
  return c;
}

export async function getCities() {
  const rows = await db
    .selectDistinct({ city: s.offers.city, country: s.offers.country })
    .from(s.offers)
    .where(sql`${s.offers.city} is not null`)
    .orderBy(asc(s.offers.country), asc(s.offers.city));
  return rows as { city: string; country: Country }[];
}

export async function getStats() {
  const [row] = await db
    .select({
      courses: sql<number>`(select count(*) from ${s.courses})`,
      offers: sql<number>`(select count(*) from ${s.offers} where ${s.offers.active} = 1)`,
      providers: sql<number>`(select count(*) from ${s.providers} where ${s.providers.verified} = 1)`,
    })
    .from(sql`(select 1)`);
  return row;
}

/** Loads one session with its offer and course, for the booking page. */
export async function getSession(lang: Locale, sessionId: number) {
  const [r] = await db
    .select({ session: s.sessions, offer: s.offers, course: s.courses, provider: s.providers.name })
    .from(s.sessions)
    .innerJoin(s.offers, eq(s.sessions.offerId, s.offers.id))
    .innerJoin(s.courses, eq(s.offers.courseId, s.courses.id))
    .innerJoin(s.providers, eq(s.offers.providerId, s.providers.id))
    .where(eq(s.sessions.id, sessionId));
  if (!r) return undefined;
  return {
    id: r.session.id,
    date: r.session.startDate,
    seatsLeft: r.session.seatsTotal - r.session.seatsTaken,
    courseSlug: r.course.slug,
    courseTitle: pick(r.course, "title", lang),
    provider: r.provider,
    city: r.offer.city,
    country: r.offer.country,
    format: r.offer.format,
    language: r.offer.language,
    priceCents: r.offer.priceCents,
    active: r.offer.active,
  };
}

export async function getBooking(lang: Locale, reference: string) {
  const [b] = await db.select().from(s.bookings).where(eq(s.bookings.reference, reference));
  if (!b) return undefined;
  const session = await getSession(lang, b.sessionId);
  return session && { ...b, session };
}

/** VAT rate per country for training services, in basis points. */
export const vatRateBps: Record<Country, number> = { BE: 2100, NL: 2100 };
