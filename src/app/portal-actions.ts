"use server";

import { and, eq, isNull, like, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema as s } from "@/db";
import type { PlanId, UserRole } from "@/db/schema";
import { hasLocale, pick, type Locale } from "@/i18n/config";
import { day, money, todayIso } from "@/i18n/format";
import type { FormState } from "@/app/actions";
import {
  createLoginToken,
  endSession,
  portalPath,
  redeemLoginToken,
  showLoginLinkOnScreen,
  viewerWithRole,
  type Viewer,
} from "@/lib/auth";
import { vatRateBps } from "@/lib/catalog";
import { commissionBps, pilotOffer, subscriptionPlans } from "@/lib/commercial";
import { saveFile } from "@/lib/files";
import { mail } from "@/lib/mail-templates";
import { sendMails, siteUrl } from "@/lib/mail";
import { withVat } from "@/lib/money";
import { linkParticipants } from "@/lib/portal/link";

/*
 * Server actions of the three portals. Every action checks the viewer's role and that the
 * record belongs to the viewer's provider or company before changing anything.
 * The static demo replaces this file with src/lib/demo-portal-actions.ts.
 */

type Action = (prev: FormState, fd: FormData) => Promise<FormState>;

const langOf = (fd: FormData): Locale => {
  const l = String(fd.get("lang") ?? "");
  return hasLocale(l) ? l : "nl";
};
const echo = (fd: FormData) =>
  Object.fromEntries([...fd.entries()].filter(([k, v]) => typeof v === "string" && !k.startsWith("$")) as [string, string][]);
const invalid = (e: z.ZodError, fd: FormData): FormState => ({
  error: "invalid",
  fields: [...new Set(e.issues.map((i) => i.path.join(".")))],
  values: echo(fd),
});
const gone: FormState = { error: "gone" };

const id = z.coerce.number().int().positive();
const text = (max = 200) => z.string().trim().max(max).transform((v) => v || null);
const required = (max = 200) => z.string().trim().min(1).max(max);
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const optionalDate = z.union([z.literal(""), isoDate]).transform((v) => v || null);
/** A price typed in euro ("120" or "120,50"); empty means "price on request". */
const euro = z
  .string()
  .trim()
  .transform((v) => v.replace(",", "."))
  .refine((v) => v === "" || (/^\d+(\.\d{1,2})?$/.test(v) && Number(v) <= 100_000))
  .transform((v) => (v === "" ? null : Math.round(Number(v) * 100)));
const percent = z.coerce.number().min(0).max(50).transform((v) => Math.round(v * 100));
const checkbox = z.literal("on").optional().transform(Boolean);
const formats = z.enum(["classroom", "online", "blended"]);
const teachLang = z.enum(["nl", "fr", "en"]);
const regions = z.union([z.literal(""), z.enum(["flanders", "brussels", "wallonia"])]).transform((v) => v || null);

/** Wraps an action: checks the role, parses the form, catches errors and refreshes pages. */
function guarded<T extends z.ZodType>(
  role: UserRole,
  schema: T,
  run: (v: Viewer, d: z.infer<T>, fd: FormData) => Promise<FormState | void>,
  opts: { refreshCatalogue?: boolean } = {},
): Action {
  return async (_prev, fd) => {
    const viewer = await viewerWithRole(role);
    if (!viewer) return { error: "gone" };
    const parsed = schema.safeParse(Object.fromEntries(fd));
    if (!parsed.success) return invalid(parsed.error, fd);
    let result: FormState | void;
    try {
      result = await run(viewer, parsed.data, fd);
    } catch (e) {
      console.error(`${role} action failed`, e);
      return { error: "generic", values: echo(fd) };
    }
    revalidatePath(`/[lang]/${portalPath[role]}`, "layout");
    if (opts.refreshCatalogue) revalidatePath("/[lang]", "layout");
    return result ?? { ok: true };
  };
}

/* ---------- Login ---------- */

export async function requestLogin(_prev: FormState, fd: FormData): Promise<FormState> {
  const lang = langOf(fd);
  const parsed = z.object({ email: z.string().trim().toLowerCase().email().max(200) }).safeParse(Object.fromEntries(fd));
  if (!parsed.success) return invalid(parsed.error, fd);
  try {
    const [user] = await db.select().from(s.users).where(eq(s.users.email, parsed.data.email));
    // Same answer whether or not the address has an account, so nobody can probe for accounts.
    if (!user) return { ok: true };
    const path = `/${lang}/login/${await createLoginToken(user.id)}`;
    const link = siteUrl(path);
    await sendMails([{ ...mail("loginLink", lang, user.email, { name: user.name, link }), secret: link }]);
    return { ok: true, link: showLoginLinkOnScreen() ? path : undefined };
  } catch (e) {
    console.error("requestLogin failed", e);
    return { error: "generic", values: echo(fd) };
  }
}

export async function confirmLogin(_prev: FormState, fd: FormData): Promise<FormState> {
  const lang = langOf(fd);
  const viewer = await redeemLoginToken(String(fd.get("token") ?? ""));
  if (!viewer) return gone;
  redirect(`/${lang}/${portalPath[viewer.role]}`);
}

export async function logout(_prev: FormState, fd: FormData): Promise<FormState> {
  await endSession();
  redirect(`/${langOf(fd)}`);
}

/* ---------- Provider portal ---------- */

/** The offer, if it belongs to the viewer's provider. */
async function ownOffer(v: Viewer, offerId: number) {
  const [o] = await db.select().from(s.offers).where(and(eq(s.offers.id, offerId), eq(s.offers.providerId, v.providerId!)));
  return o;
}

async function ownSession(v: Viewer, sessionId: number) {
  const [r] = await db
    .select({ session: s.sessions })
    .from(s.sessions)
    .innerJoin(s.offers, eq(s.sessions.offerId, s.offers.id))
    .where(and(eq(s.sessions.id, sessionId), eq(s.offers.providerId, v.providerId!)));
  return r?.session;
}

const offerFields = {
  city: text(100),
  region: regions,
  format: formats,
  language: teachLang,
  price: euro,
};

export const saveOffer = guarded(
  "provider",
  z.object({ offerId: id, active: checkbox, ...offerFields }),
  async (v, d) => {
    if (!(await ownOffer(v, d.offerId))) return gone;
    await db
      .update(s.offers)
      .set({ city: d.format === "online" ? null : d.city, region: d.format === "online" ? null : d.region, format: d.format, language: d.language, priceCents: d.price, active: d.active })
      .where(eq(s.offers.id, d.offerId));
  },
  { refreshCatalogue: true },
);

const slugify = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 70) || "course";

async function uniqueSlug(table: typeof s.courses | typeof s.providers, base: string) {
  const taken = new Set(
    (await db.select({ slug: table.slug }).from(table).where(like(table.slug, `${base}%`))).map((r) => r.slug),
  );
  let slug = base;
  for (let i = 2; taken.has(slug); i++) slug = `${base}-${i}`;
  return slug;
}

/** Adds an offer for an existing course, or for a new course the provider names. */
export const createOffer = guarded(
  "provider",
  z
    .object({
      courseId: z.union([z.literal(""), id]),
      newTitle: text(150),
      categoryId: text(60),
      ...offerFields,
    })
    .refine((d) => d.courseId !== "" || (d.newTitle && d.categoryId), { path: ["newTitle"] }),
  async (v, d) => {
    let courseId = d.courseId === "" ? null : d.courseId;
    if (!courseId) {
      const [cat] = await db.select().from(s.categories).where(eq(s.categories.id, d.categoryId!));
      if (!cat) return { error: "invalid", fields: ["categoryId"] };
      const title = d.newTitle!;
      const [c] = await db
        .insert(s.courses)
        .values({
          slug: await uniqueSlug(s.courses, slugify(title)),
          categoryId: cat.id,
          titleNl: title,
          titleFr: title,
          titleEn: title,
        })
        .returning({ id: s.courses.id });
      courseId = c.id;
    }
    const online = d.format === "online";
    await db.insert(s.offers).values({
      courseId,
      providerId: v.providerId!,
      city: online ? null : d.city,
      region: online ? null : d.region,
      country: "BE",
      format: d.format,
      language: d.language,
      priceCents: d.price,
    });
  },
  { refreshCatalogue: true },
);

export const createSession = guarded(
  "provider",
  z.object({ offerId: id, date: isoDate, seats: z.coerce.number().int().min(1).max(500) }),
  async (v, d) => {
    if (!(await ownOffer(v, d.offerId))) return gone;
    if (d.date < todayIso()) return { error: "invalid", fields: ["date"] };
    await db.insert(s.sessions).values({ offerId: d.offerId, startDate: d.date, seatsTotal: d.seats });
  },
  { refreshCatalogue: true },
);

/** Changes the number of seats. It can't go below the seats already booked. */
export const updateSession = guarded(
  "provider",
  z.object({ sessionId: id, seats: z.coerce.number().int().min(0).max(500) }),
  async (v, d) => {
    const sess = await ownSession(v, d.sessionId);
    if (!sess) return gone;
    if (d.seats < sess.seatsTaken) return { error: "seats" };
    await db.update(s.sessions).set({ seatsTotal: d.seats }).where(eq(s.sessions.id, d.sessionId));
  },
  { refreshCatalogue: true },
);

/** Removes a date without bookings. Dates with bookings can only be closed (0 extra seats). */
export const deleteSession = guarded(
  "provider",
  z.object({ sessionId: id }),
  async (v, d) => {
    const sess = await ownSession(v, d.sessionId);
    if (!sess) return gone;
    const [b] = await db.select({ id: s.bookings.id }).from(s.bookings).where(eq(s.bookings.sessionId, d.sessionId)).limit(1);
    if (b) return { error: "seats" };
    await db.delete(s.sessions).where(eq(s.sessions.id, d.sessionId));
  },
  { refreshCatalogue: true },
);

/** Confirms the price of a "price on request" booking, so MCL can invoice it. */
export const setBookingPrice = guarded(
  "provider",
  z.object({ bookingId: id, price: euro.refine((v) => v !== null && v > 0).transform((v) => v!) }),
  async (v, d) => {
    const [row] = await db
      .select({ id: s.bookings.id })
      .from(s.bookings)
      .innerJoin(s.sessions, eq(s.bookings.sessionId, s.sessions.id))
      .innerJoin(s.offers, eq(s.sessions.offerId, s.offers.id))
      .where(and(eq(s.bookings.id, d.bookingId), eq(s.offers.providerId, v.providerId!), isNull(s.bookings.unitPriceCents)));
    if (!row) return gone;
    await db.update(s.bookings).set({ unitPriceCents: d.price }).where(eq(s.bookings.id, d.bookingId));
  },
);

export const saveProviderProfile = guarded(
  "provider",
  z.object({
    email: z.string().trim().email().max(200),
    website: z.union([z.literal(""), z.string().trim().url().max(300)]).transform((v) => v || null),
    city: text(100),
    vatNumber: text(30),
    aboutNl: text(2000),
    aboutFr: text(2000),
    aboutEn: text(2000),
    recognitions: text(2000),
  }),
  async (v, d) => {
    await db.update(s.providers).set(d).where(eq(s.providers.id, v.providerId!));
  },
  { refreshCatalogue: true },
);

export const uploadDocument = guarded(
  "provider",
  z.object({
    kind: z.enum(["recognition", "insurance", "company", "trainer", "other"]),
    title: required(150),
    validUntil: optionalDate,
  }),
  async (v, d, fd) => {
    const file = fd.get("file");
    let fileKey: string | null = null;
    let fileName: string | null = null;
    if (file instanceof File && file.size > 0) {
      try {
        fileKey = await saveFile(file);
        fileName = file.name.slice(0, 200);
      } catch {
        return { error: "file", values: echo(fd) };
      }
    } else return { error: "invalid", fields: ["file"], values: echo(fd) };
    await db.insert(s.providerDocuments).values({ providerId: v.providerId!, ...d, fileKey, fileName });
  },
);

export const changePlan = guarded(
  "provider",
  z.object({ plan: z.enum(subscriptionPlans.map((p) => p.id) as [PlanId, ...PlanId[]]) }),
  async (v, d) => {
    const [p] = await db.select().from(s.providers).where(eq(s.providers.id, v.providerId!));
    await db
      .update(s.providers)
      .set({ plan: d.plan, planStatus: p.planStatus === "cancelled" ? "active" : p.planStatus })
      .where(eq(s.providers.id, v.providerId!));
  },
);

export const cancelPlan = guarded("provider", z.object({}), async (v) => {
  await db.update(s.providers).set({ planStatus: "cancelled" }).where(eq(s.providers.id, v.providerId!));
});

/* ---------- Admin portal (MCL Opleidingen) ---------- */

const addMonths = (iso: string, months: number) => {
  const [y, m, dd] = iso.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + months, dd));
  return d.toISOString().slice(0, 10);
};

/** Creates a user and e-mails a login link. Used when a provider or company gets access. */
async function inviteUserAccount(lang: Locale, u: { email: string; name: string; role: UserRole; providerId?: number; companyId?: number }) {
  const email = u.email.toLowerCase();
  const [existing] = await db.select({ id: s.users.id }).from(s.users).where(eq(s.users.email, email));
  if (existing) return false;
  const [user] = await db
    .insert(s.users)
    .values({ email, name: u.name, role: u.role, providerId: u.providerId ?? null, companyId: u.companyId ?? null })
    .returning({ id: s.users.id });
  const link = siteUrl(`/${lang}/login/${await createLoginToken(user.id)}`);
  await sendMails([{ ...mail("accountInvite", lang, email, { name: u.name, link }), secret: link }]);
  return true;
}

/**
 * Turns an application into a provider (not yet visible on the site) with a user account.
 * The first pilot partners get the free months from the business plan.
 */
export const approveApplication = guarded(
  "admin",
  z.object({ applicationId: id, lang: teachLang }),
  async (_v, d) => {
    const [app] = await db.select().from(s.providerApplications).where(eq(s.providerApplications.id, d.applicationId));
    if (!app || app.status !== "new") return gone;
    const [{ n }] = await db.select({ n: sql<number>`count(*)` }).from(s.providers);
    const pilot = n < pilotOffer.partners;
    const [p] = await db
      .insert(s.providers)
      .values({
        slug: await uniqueSlug(s.providers, slugify(app.organisation)),
        name: app.organisation,
        country: app.country,
        website: app.website,
        email: app.email,
        commissionBps: commissionBps.open,
        inCompanyCommissionBps: commissionBps.inCompany,
        recognitions: app.recognitions,
        verified: false,
        planStatus: pilot ? "trial" : "active",
        trialEndsOn: pilot ? addMonths(todayIso(), pilotOffer.freeMonths) : null,
      })
      .returning({ id: s.providers.id });
    await db.update(s.providerApplications).set({ status: "approved" }).where(eq(s.providerApplications.id, app.id));
    await inviteUserAccount(d.lang, { email: app.email, name: app.contactName, role: "provider", providerId: p.id });
  },
);

export const rejectApplication = guarded("admin", z.object({ applicationId: id }), async (_v, d) => {
  await db.update(s.providerApplications).set({ status: "rejected" }).where(eq(s.providerApplications.id, d.applicationId));
});

/** Publishes a provider on the site, or takes it off (suspend). */
export const setProviderVisibility = guarded(
  "admin",
  z.object({ providerId: id, visible: z.enum(["1", "0"]) }),
  async (_v, d) => {
    const visible = d.visible === "1";
    await db
      .update(s.providers)
      .set({ verified: visible, suspendedAt: visible ? null : new Date().toISOString() })
      .where(eq(s.providers.id, d.providerId));
  },
  { refreshCatalogue: true },
);

export const saveProviderTerms = guarded(
  "admin",
  z.object({
    providerId: id,
    plan: z.enum(["start", "pro", "premium"]),
    planStatus: z.enum(["trial", "active", "cancelled"]),
    trialEndsOn: optionalDate,
    commission: percent,
    inCompanyCommission: percent,
    sponsored: checkbox,
  }),
  async (_v, d) => {
    await db
      .update(s.providers)
      .set({
        plan: d.plan,
        planStatus: d.planStatus,
        trialEndsOn: d.trialEndsOn,
        commissionBps: d.commission,
        inCompanyCommissionBps: d.inCompanyCommission,
        sponsored: d.sponsored,
      })
      .where(eq(s.providers.id, d.providerId));
  },
  { refreshCatalogue: true },
);

export const inviteUser = guarded(
  "admin",
  z.object({
    lang: teachLang,
    email: z.string().trim().email().max(200),
    name: required(),
    role: z.enum(["admin", "provider", "company"]),
    providerId: z.union([z.literal(""), id]).transform((v) => (v === "" ? undefined : v)),
    companyId: z.union([z.literal(""), id]).transform((v) => (v === "" ? undefined : v)),
  }),
  async (_v, d) => {
    if (d.role === "provider" && !d.providerId) return { error: "invalid", fields: ["providerId"] };
    if (d.role === "company" && !d.companyId) return { error: "invalid", fields: ["companyId"] };
    const created = await inviteUserAccount(d.lang, d);
    if (!created) return { error: "invalid", fields: ["email"] };
  },
);

export const createCompany = guarded(
  "admin",
  z.object({
    lang: teachLang,
    name: required(),
    vatNumber: text(30),
    invoiceEmail: z.string().trim().email().max(200),
    contactName: required(),
  }),
  async (_v, d) => {
    const [c] = await db
      .insert(s.companies)
      .values({ name: d.name, vatNumber: d.vatNumber, invoiceEmail: d.invoiceEmail })
      .returning({ id: s.companies.id });
    await inviteUserAccount(d.lang, { email: d.invoiceEmail, name: d.contactName, role: "company", companyId: c.id });
  },
);

export const reviewDocument = guarded(
  "admin",
  z.object({ documentId: id, decision: z.enum(["approved", "rejected"]), note: text(500) }),
  async (_v, d) => {
    await db
      .update(s.providerDocuments)
      .set({ status: d.decision, reviewNote: d.note, reviewedAt: new Date().toISOString() })
      .where(eq(s.providerDocuments.id, d.documentId));
  },
);

/** Next invoice number for this year: UP-2026-0001, UP-2026-0002, ... */
async function nextInvoiceNumber(tx: Pick<typeof db, "select">, year: string) {
  const [{ last }] = await tx
    .select({ last: sql<string | null>`max(${s.invoices.number})` })
    .from(s.invoices)
    .where(like(s.invoices.number, `UP-${year}-%`));
  const n = last ? Number(last.slice(-4)) + 1 : 1;
  return `UP-${year}-${String(n).padStart(4, "0")}`;
}

/** MCL invoices the customer for a booking with a known price, or for an accepted quote. */
export const createInvoice = guarded(
  "admin",
  z.object({ bookingId: z.union([z.literal(""), id]), quoteId: z.union([z.literal(""), id]) }),
  async (_v, d) => {
    const today = todayIso();
    let line: Omit<typeof s.invoices.$inferInsert, "number" | "issueDate" | "dueDate" | "vatCents">;
    let paid = false;
    let locale: Locale = "nl";
    if (d.bookingId !== "") {
      const [r] = await db
        .select({ b: s.bookings, date: s.sessions.startDate, course: s.courses, company: s.companies, existing: s.invoices.id })
        .from(s.bookings)
        .innerJoin(s.sessions, eq(s.bookings.sessionId, s.sessions.id))
        .innerJoin(s.offers, eq(s.sessions.offerId, s.offers.id))
        .innerJoin(s.courses, eq(s.offers.courseId, s.courses.id))
        .leftJoin(s.companies, eq(s.bookings.companyId, s.companies.id))
        .leftJoin(s.invoices, and(eq(s.invoices.bookingId, s.bookings.id), sql`${s.invoices.status} != 'cancelled'`))
        .where(eq(s.bookings.id, d.bookingId));
      if (!r || r.existing || r.b.unitPriceCents === null || r.b.status !== "confirmed") return gone;
      const l = r.b.locale;
      locale = l;
      line = {
        bookingId: r.b.id,
        companyId: r.b.companyId,
        customerName: r.company?.name ?? r.b.companyName,
        customerVat: r.company?.vatNumber ?? r.b.vatNumber,
        customerEmail: r.company?.invoiceEmail ?? r.b.email,
        description: `${pick(r.course, "title", l)}, ${day(r.date, l)} · ${r.b.seats} × ${money(r.b.unitPriceCents, l)} · ${r.b.reference}`,
        netCents: r.b.unitPriceCents * r.b.seats,
        vatRateBps: r.b.vatRateBps,
      };
      paid = r.b.paymentStatus === "paid";
    } else if (d.quoteId !== "") {
      const [r] = await db
        .select({ q: s.quotes, req: s.quoteRequests, company: s.companies, existing: s.invoices.id, provider: s.providers.name })
        .from(s.quotes)
        .innerJoin(s.quoteRequests, eq(s.quotes.requestId, s.quoteRequests.id))
        .innerJoin(s.providers, eq(s.quotes.providerId, s.providers.id))
        .leftJoin(s.companies, eq(s.quoteRequests.companyId, s.companies.id))
        .leftJoin(s.invoices, and(eq(s.invoices.quoteId, s.quotes.id), sql`${s.invoices.status} != 'cancelled'`))
        .where(eq(s.quotes.id, d.quoteId));
      if (!r || r.existing || r.q.status !== "accepted") return gone;
      locale = r.req.locale;
      line = {
        quoteId: r.q.id,
        companyId: r.req.companyId,
        customerName: r.company?.name ?? r.req.companyName,
        customerVat: r.company?.vatNumber ?? null,
        customerEmail: r.company?.invoiceEmail ?? r.req.email,
        description: `${r.req.topic} (in-company, ${r.provider}) · ${r.q.dates}`,
        netCents: r.q.totalCents,
        vatRateBps: vatRateBps[r.req.country],
      };
    } else return { error: "invalid" };

    const { vatCents, totalCents } = withVat(line.netCents, line.vatRateBps);
    const number = await db.transaction(async (tx) => {
      const number = await nextInvoiceNumber(tx, today.slice(0, 4));
      await tx.insert(s.invoices).values({
        ...line,
        number,
        vatCents,
        issueDate: today,
        dueDate: addDays(today, 30),
        status: paid ? "paid" : "open",
        paidAt: paid ? new Date().toISOString() : null,
      });
      return number;
    });
    await sendMails([
      mail("invoiceIssued", locale, line.customerEmail, {
        number,
        total: money(totalCents, locale),
        link: siteUrl(`/${locale}/account/invoices#${number}`),
      }),
    ]);
  },
);

const addDays = (iso: string, days: number) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
};

export const setInvoiceStatus = guarded(
  "admin",
  z.object({ invoiceId: id, status: z.enum(["open", "paid", "cancelled"]) }),
  async (_v, d) => {
    await db
      .update(s.invoices)
      .set({ status: d.status, paidAt: d.status === "paid" ? new Date().toISOString() : null })
      .where(eq(s.invoices.id, d.invoiceId));
  },
);

/** Cancels a booking and gives its seats back. Refunds are handled outside the platform for now. */
export const cancelBooking = guarded(
  "admin",
  z.object({ bookingId: id }),
  async (_v, d) => {
    await db.transaction(async (tx) => {
      const [b] = await tx
        .update(s.bookings)
        .set({ status: "cancelled", cancelledAt: new Date().toISOString() })
        .where(and(eq(s.bookings.id, d.bookingId), eq(s.bookings.status, "confirmed")))
        .returning({ sessionId: s.bookings.sessionId, seats: s.bookings.seats });
      if (b)
        await tx
          .update(s.sessions)
          .set({ seatsTaken: sql`max(0, ${s.sessions.seatsTaken} - ${b.seats})` })
          .where(eq(s.sessions.id, b.sessionId));
    });
  },
  { refreshCatalogue: true },
);

export const updateComplaint = guarded(
  "admin",
  z.object({ complaintId: id, status: z.enum(["open", "in_progress", "resolved"]), response: text(4000) }),
  async (_v, d) => {
    const [c] = await db.select().from(s.complaints).where(eq(s.complaints.id, d.complaintId));
    if (!c) return gone;
    await db
      .update(s.complaints)
      .set({ status: d.status, response: d.response, resolvedAt: d.status === "resolved" ? new Date().toISOString() : null })
      .where(eq(s.complaints.id, d.complaintId));
    if (d.response && d.response !== c.response)
      await sendMails([mail("complaintAnswered", "nl", c.email, { subject: c.subject, response: d.response, link: siteUrl("/nl/account/support") })]);
  },
);

/* ---------- Company portal ---------- */

export const saveCompany = guarded(
  "company",
  z.object({
    name: required(),
    vatNumber: text(30),
    address: text(300),
    invoiceEmail: z.string().trim().email().max(200),
  }),
  async (v, d) => {
    await db.update(s.companies).set(d).where(eq(s.companies.id, v.companyId!));
  },
);

export const saveEmployee = guarded(
  "company",
  z.object({
    employeeId: z.union([z.literal(""), id]),
    fullName: required(),
    email: z.union([z.literal(""), z.string().trim().email().max(200)]).transform((x) => x || null),
    jobTitle: text(100),
    active: checkbox,
  }),
  async (v, d) => {
    const values = { fullName: d.fullName, email: d.email, jobTitle: d.jobTitle };
    if (d.employeeId === "") {
      await db.insert(s.employees).values({ ...values, companyId: v.companyId! });
      return { ok: true, reset: true } as FormState;
    }
    await db
      .update(s.employees)
      .set({ ...values, active: d.active })
      .where(and(eq(s.employees.id, d.employeeId), eq(s.employees.companyId, v.companyId!)));
  },
);

export const relinkParticipants = guarded("company", z.object({}), async (v) => {
  await linkParticipants(v.companyId!);
});

export const fileComplaint = guarded(
  "company",
  z.object({ bookingId: z.union([z.literal(""), id]), subject: required(150), body: required(4000) }),
  async (v, d) => {
    let providerId: number | null = null;
    let bookingId: number | null = null;
    if (d.bookingId !== "") {
      const [b] = await db
        .select({ id: s.bookings.id, providerId: s.offers.providerId })
        .from(s.bookings)
        .innerJoin(s.sessions, eq(s.bookings.sessionId, s.sessions.id))
        .innerJoin(s.offers, eq(s.sessions.offerId, s.offers.id))
        .where(and(eq(s.bookings.id, d.bookingId), eq(s.bookings.companyId, v.companyId!)));
      if (!b) return gone;
      bookingId = b.id;
      providerId = b.providerId;
    }
    await db.insert(s.complaints).values({ companyId: v.companyId, bookingId, providerId, email: v.email, subject: d.subject, body: d.body });
    const admins = await db.select({ email: s.users.email }).from(s.users).where(eq(s.users.role, "admin"));
    await sendMails(admins.map((a) => mail("complaintNew", "nl", a.email, { subject: d.subject, link: siteUrl("/nl/admin/complaints") })));
    return { ok: true, reset: true } as FormState;
  },
);
