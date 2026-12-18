import "server-only";
import { and, asc, eq, gte, inArray, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { pick, type Locale } from "@/i18n/config";
import { todayIso } from "@/i18n/format";
import type { Country, CourseFormat, Region, TeachLanguage } from "@/db/schema";
import { activeCountries } from "./markets";
import { filterCourses, type SearchFilters } from "./search";

export type Category = { id: string; icon: string; name: string; desc: string };

export async function getCategories(lang: Locale): Promise<Category[]> {
  const rows = await db.select().from(s.categories).orderBy(asc(s.categories.sortOrder));
  return rows.map((r) => ({ id: r.id, icon: r.icon, name: pick(r, "name", lang), desc: pick(r, "desc", lang) }));
}

export type SessionInfo = { id: number; date: string; seatsLeft: number; seatsTotal: number };
export type OfferInfo = {
  id: number;
  provider: string;
  providerSlug: string;
  /** Paid visibility: always shown with a "sponsored" label. */
  sponsored: boolean;
  city: string | null;
  country: Country;
  region: Region | null;
  format: CourseFormat;
  language: TeachLanguage;
  /** Euro cents excl. VAT, or null for "price on request". */
  priceCents: number | null;
  sessions: SessionInfo[];
};
export type CourseInfo = {
  id: number;
  slug: string;
  categoryId: string;
  title: string;
  summary: string | null;
  duration: string | null;
  certificate: string | null;
  audience: string | null;
  requirements: string | null;
  /** The provider's course or recognition code. */
  code: string | null;
  offers: OfferInfo[];
};

/** Loads every active offer with its upcoming sessions, grouped per course. */
async function loadCatalog(lang: Locale, courseSlug?: string): Promise<CourseInfo[]> {
  const today = todayIso();
  const rows = await db
    .select({
      course: s.courses,
      offer: s.offers,
      provider: { name: s.providers.name, slug: s.providers.slug, sponsored: s.providers.sponsored },
      session: s.sessions,
    })
    .from(s.offers)
    .innerJoin(s.courses, eq(s.offers.courseId, s.courses.id))
    .innerJoin(s.providers, eq(s.offers.providerId, s.providers.id))
    .leftJoin(s.sessions, and(eq(s.sessions.offerId, s.offers.id), gte(s.sessions.startDate, today)))
    .where(
      and(
        eq(s.offers.active, true),
        eq(s.providers.verified, true),
        inArray(s.offers.country, activeCountries),
        courseSlug ? eq(s.courses.slug, courseSlug) : undefined,
      ),
    )
    .orderBy(sql`${s.offers.priceCents} is null`, asc(s.offers.priceCents), asc(s.offers.city), asc(s.sessions.startDate));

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
        audience: pick(r.course, "audience", lang),
        requirements: pick(r.course, "requirements", lang),
        code: r.course.code,
        offers: [],
      };
      courses.set(c.id, c);
    }
    let o = offers.get(r.offer.id);
    if (!o) {
      o = {
        id: r.offer.id,
        provider: r.provider.name,
        providerSlug: r.provider.slug,
        sponsored: r.provider.sponsored,
        city: r.offer.city,
        country: r.offer.country,
        region: r.offer.region,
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

export { minPrice, nextDate } from "./search";
export type { SearchFilters } from "./search";

/** Courses that have at least one offer matching the filters; only matching offers are kept. */
export async function searchCourses(lang: Locale, f: SearchFilters): Promise<CourseInfo[]> {
  return filterCourses(await loadCatalog(lang), f);
}

/** The whole upcoming catalogue in one language. */
export const getCatalog = (lang: Locale) => loadCatalog(lang);

export async function getCourse(lang: Locale, slug: string) {
  const [c] = await loadCatalog(lang, slug);
  return c;
}

export type ProviderInfo = {
  slug: string;
  name: string;
  city: string | null;
  website: string | null;
  about: string | null;
  recognitions: string[];
  sponsored: boolean;
  /** Upcoming courses of this provider, with only its own offers. */
  courses: CourseInfo[];
};

/** A verified provider with its upcoming courses, or undefined. */
export async function getProvider(lang: Locale, slug: string): Promise<ProviderInfo | undefined> {
  const [p] = await db
    .select()
    .from(s.providers)
    .where(and(eq(s.providers.slug, slug), eq(s.providers.verified, true)));
  if (!p) return undefined;
  const courses = (await loadCatalog(lang))
    .map((c) => ({ ...c, offers: c.offers.filter((o) => o.providerSlug === slug) }))
    .filter((c) => c.offers.length > 0)
    .sort((a, b) => a.title.localeCompare(b.title));
  return {
    slug: p.slug,
    name: p.name,
    city: p.city,
    website: p.website,
    about: pick(p, "about", lang),
    recognitions: (p.recognitions ?? "").split("\n").map((x) => x.trim()).filter(Boolean),
    sponsored: p.sponsored,
    courses,
  };
}

export async function getProviderSlugs() {
  const rows = await db.select({ slug: s.providers.slug }).from(s.providers).where(eq(s.providers.verified, true));
  return rows.map((r) => r.slug);
}

export async function getCourseSlugs() {
  const rows = await db.select({ slug: s.courses.slug }).from(s.courses);
  return rows.map((r) => r.slug);
}

export type City = { city: string; country: Country; region: Region | null };

export async function getCities() {
  const rows = await db
    .selectDistinct({ city: s.offers.city, country: s.offers.country, region: s.offers.region })
    .from(s.offers)
    .where(and(sql`${s.offers.city} is not null`, inArray(s.offers.country, activeCountries)))
    .orderBy(asc(s.offers.country), asc(s.offers.city));
  return rows as City[];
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
