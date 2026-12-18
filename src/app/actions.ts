"use server";

import { randomBytes } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema as s } from "@/db";
import { hasLocale, type Locale } from "@/i18n/config";
import { day, money } from "@/i18n/format";
import { getSession, vatRateBps } from "@/lib/catalog";
import { commissionBps } from "@/lib/commercial";
import { mail } from "@/lib/mail-templates";
import { settlePayment, startPayment } from "@/lib/payments";
import { sendMails, siteUrl } from "@/lib/mail";
import { getViewer } from "@/lib/auth";
import { linkParticipants } from "@/lib/portal/link";

export type FormState = {
  ok?: boolean;
  error?: "invalid" | "seats" | "gone" | "generic" | "file";
  /** The form may be cleared (e.g. after adding a record). */
  reset?: boolean;
  fields?: string[];
  /** Set by the static demo, where nothing is saved. */
  demo?: boolean;
  /** What the user typed, so the form can show it again after an error. */
  values?: Record<string, string>;
  /** Where to follow up, e.g. the customer's page with quotes. */
  link?: string;
};

/** Text values of a form, without hidden framework fields. */
const echo = (fd: FormData) =>
  Object.fromEntries([...fd.entries()].filter(([k, v]) => typeof v === "string" && !k.startsWith("$")) as [string, string][]);

const optional = z
  .string()
  .trim()
  .max(200)
  .transform((v) => v || null);

const langOf = (fd: FormData): Locale => {
  const l = String(fd.get("lang") ?? "");
  return hasLocale(l) ? l : "nl";
};

const invalid = (e: z.ZodError, fd: FormData): FormState => ({
  error: "invalid",
  fields: [...new Set(e.issues.map((i) => i.path.join(".")))],
  values: echo(fd),
});

/** Long random token for private links (quote requests, invites). */
const newToken = () => randomBytes(18).toString("base64url");

/** Reference like LH-7K3QX9: no 0/O/1/I to avoid typos on the phone. */
function newReference() {
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  const bytes = randomBytes(6);
  return "LH-" + [...bytes].map((b) => alphabet[b % alphabet.length]).join("");
}

const bookingSchema = z.object({
  sessionId: z.coerce.number().int().positive(),
  companyName: z.string().trim().min(1).max(200),
  vatNumber: optional,
  contactName: z.string().trim().min(1).max(200),
  email: z.string().trim().email().max(200),
  phone: optional,
  purchaseOrder: optional,
  participants: z.array(z.string().trim().min(1).max(200)).min(1).max(50),
  terms: z.literal("on"),
});

export async function createBooking(_prev: FormState, fd: FormData): Promise<FormState> {
  const lang = langOf(fd);
  const parsed = bookingSchema.safeParse({
    ...Object.fromEntries(fd),
    participants: fd.getAll("participant").map(String),
  });
  if (!parsed.success) return invalid(parsed.error, fd);
  const d = parsed.data;
  const seats = d.participants.length;
  // Bookings made while logged in to a company account show up in its portal.
  const viewer = await getViewer();
  const companyId = viewer?.role === "company" ? viewer.companyId : null;

  let booked: { reference: string; unitPriceCents: number | null; vatRateBps: number };
  try {
    booked = await db.transaction(async (tx) => {
      const [row] = await tx
        .select({ offer: s.offers, session: s.sessions, commissionBps: s.providers.commissionBps })
        .from(s.sessions)
        .innerJoin(s.offers, eq(s.sessions.offerId, s.offers.id))
        .innerJoin(s.providers, eq(s.offers.providerId, s.providers.id))
        .where(eq(s.sessions.id, d.sessionId));
      if (!row || !row.offer.active) throw new BookingError("gone");

      // Take the seats only if they are still free; this guards against two bookings racing.
      const taken = await tx
        .update(s.sessions)
        .set({ seatsTaken: sql`${s.sessions.seatsTaken} + ${seats}` })
        .where(
          and(
            eq(s.sessions.id, d.sessionId),
            sql`${s.sessions.seatsTotal} - ${s.sessions.seatsTaken} >= ${seats}`,
          ),
        )
        .returning({ id: s.sessions.id });
      if (taken.length === 0) throw new BookingError("seats");

      const ref = newReference();
      const [booking] = await tx
        .insert(s.bookings)
        .values({
          reference: ref,
          sessionId: d.sessionId,
          companyName: d.companyName,
          vatNumber: d.vatNumber,
          contactName: d.contactName,
          email: d.email,
          phone: d.phone,
          purchaseOrder: d.purchaseOrder,
          seats,
          unitPriceCents: row.offer.priceCents,
          vatRateBps: vatRateBps[row.offer.country],
          locale: lang,
          companyId,
          commissionBps: row.commissionBps,
        })
        .returning({ id: s.bookings.id });
      await tx.insert(s.participants).values(d.participants.map((fullName) => ({ bookingId: booking.id, fullName })));
      return { reference: ref, unitPriceCents: row.offer.priceCents, vatRateBps: vatRateBps[row.offer.country] };
    });
  } catch (e) {
    if (e instanceof BookingError) return { error: e.code, values: echo(fd) };
    console.error("createBooking failed", e);
    return { error: "generic", values: echo(fd) };
  }
  const { reference } = booked;
  if (companyId) await linkParticipants(companyId).catch((e) => console.error("linkParticipants failed", e));
  await sendBookingMails(lang, reference, d);

  // Courses with a price are paid online; "price on request" bookings are invoiced later.
  let next = `/${lang}/bookings/${reference}`;
  if (booked.unitPriceCents !== null) {
    const net = booked.unitPriceCents * seats;
    const amountCents = net + Math.round((net * booked.vatRateBps) / 10000);
    try {
      const pay = await startPayment({ reference, amountCents, description: `Upwise ${reference}`, lang });
      await db.update(s.bookings).set({ paymentId: pay.id, paymentStatus: "open" }).where(eq(s.bookings.reference, reference));
      next = pay.checkoutUrl;
    } catch (e) {
      console.error("startPayment failed", e);
      await db.update(s.bookings).set({ paymentId: `failed_${reference}`, paymentStatus: "open" }).where(eq(s.bookings.reference, reference));
      await settlePayment(`failed_${reference}`, "failed");
      return { error: "generic", values: echo(fd) };
    }
  }
  // Seats changed: refresh the cached catalogue pages in every language.
  revalidatePath("/[lang]", "layout");
  redirect(next);
}

/** Test mode only: the simulated checkout reports the payment as paid or failed. */
export async function simulatePayment(fd: FormData) {
  const lang = langOf(fd);
  const reference = String(fd.get("reference") ?? "");
  const outcome = fd.get("outcome") === "paid" ? "paid" : "failed";
  if (process.env.MOLLIE_API_KEY) return;
  await settlePayment(`test_${reference}`, outcome);
  revalidatePath("/[lang]", "layout");
  redirect(`/${lang}/bookings/${reference}`);
}

async function sendBookingMails(lang: Locale, reference: string, d: z.infer<typeof bookingSchema>) {
  try {
    const sess = await getSession(lang, d.sessionId);
    if (!sess) return;
    const [prov] = await db
      .select({ email: s.providers.email })
      .from(s.sessions)
      .innerJoin(s.offers, eq(s.sessions.offerId, s.offers.id))
      .innerJoin(s.providers, eq(s.offers.providerId, s.providers.id))
      .where(eq(s.sessions.id, d.sessionId));
    const price =
      sess.priceCents === null
        ? { nl: "op aanvraag", fr: "sur demande", en: "on request" }[lang]
        : `${money(sess.priceCents * d.participants.length, lang)} excl. btw/HTVA/VAT`;
    const vars = {
      reference,
      course: sess.courseTitle,
      provider: sess.provider,
      date: day(sess.date, lang, true),
      place: sess.city ?? "Online",
      participants: d.participants.join(", "),
      price,
      company: d.companyName,
      contact: d.contactName,
      email: d.email,
      link: siteUrl(`/${lang}/bookings/${reference}`),
    };
    await sendMails([
      mail("bookingCustomer", lang, d.email, vars),
      ...(prov ? [mail("bookingProvider", "nl", prov.email, vars)] : []),
    ]);
  } catch (e) {
    console.error("booking mails failed", e);
  }
}

class BookingError extends Error {
  constructor(public code: "seats" | "gone") {
    super(code);
  }
}

const country = z.enum(["BE", "NL"]);
const teachLang = z.enum(["nl", "fr", "en"]);

const quoteSchema = z.object({
  topic: z.string().trim().min(1).max(200),
  participants: z.coerce.number().int().min(1).max(1000),
  period: optional,
  postcode: z.string().trim().min(3).max(12),
  country,
  language: teachLang,
  notes: z.string().trim().max(2000).transform((v) => v || null),
  companyName: z.string().trim().min(1).max(200),
  email: z.string().trim().email().max(200),
});

/**
 * Saves an in-company request and invites matching providers to quote: those that offer a
 * course with this title, or every verified provider when there is none (e.g. "Other").
 */
export async function createQuoteRequest(_prev: FormState, fd: FormData): Promise<FormState> {
  const lang = langOf(fd);
  const parsed = quoteSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return invalid(parsed.error, fd);
  const d = parsed.data;
  const token = newToken();
  const viewer = await getViewer();
  const companyId = viewer?.role === "company" ? viewer.companyId : null;
  try {
    const providers = await matchingProviders(d.topic);
    const invites = providers.map((p) => ({ ...p, token: newToken() }));
    await db.transaction(async (tx) => {
      const [req] = await tx
        .insert(s.quoteRequests)
        .values({ ...d, token, locale: lang, companyId, status: invites.length ? "sent" : "new" })
        .returning({ id: s.quoteRequests.id });
      if (invites.length)
        await tx.insert(s.quoteInvites).values(invites.map((i) => ({ requestId: req.id, providerId: i.id, token: i.token })));
    });
    const vars = {
      topic: d.topic,
      participants: d.participants,
      postcode: d.postcode,
      period: d.period ?? "-",
      company: d.companyName,
      count: invites.length,
    };
    await sendMails([
      mail("quoteRequestCustomer", lang, d.email, { ...vars, link: siteUrl(`/${lang}/quotes/${token}`) }),
      ...invites.map((i) =>
        mail("quoteInviteProvider", lang, i.email, { ...vars, provider: i.name, link: siteUrl(`/${lang}/quote-invite/${i.token}`) }),
      ),
    ]);
  } catch (e) {
    console.error("createQuoteRequest failed", e);
    return { error: "generic", values: echo(fd) };
  }
  return { ok: true, link: `/${lang}/quotes/${token}` };
}

async function matchingProviders(topic: string) {
  const offering = await db
    .selectDistinct({ id: s.providers.id, name: s.providers.name, email: s.providers.email })
    .from(s.providers)
    .innerJoin(s.offers, eq(s.offers.providerId, s.providers.id))
    .innerJoin(s.courses, eq(s.offers.courseId, s.courses.id))
    .where(
      and(
        eq(s.providers.verified, true),
        eq(s.offers.active, true),
        sql`${topic} in (${s.courses.titleNl}, ${s.courses.titleFr}, ${s.courses.titleEn})`,
      ),
    );
  if (offering.length) return offering;
  return db
    .select({ id: s.providers.id, name: s.providers.name, email: s.providers.email })
    .from(s.providers)
    .where(eq(s.providers.verified, true));
}

const quoteOfferSchema = z.object({
  token: z.string().min(10).max(100),
  total: z.coerce.number().positive().max(1_000_000),
  dates: z.string().trim().min(1).max(300),
  message: z.string().trim().max(2000).transform((v) => v || null),
});

/** A provider sends or updates its quote through its invite link. */
export async function submitQuote(_prev: FormState, fd: FormData): Promise<FormState> {
  const parsed = quoteOfferSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return invalid(parsed.error, fd);
  const d = parsed.data;
  try {
    const [row] = await db
      .select({ invite: s.quoteInvites, request: s.quoteRequests, provider: s.providers.name })
      .from(s.quoteInvites)
      .innerJoin(s.quoteRequests, eq(s.quoteInvites.requestId, s.quoteRequests.id))
      .innerJoin(s.providers, eq(s.quoteInvites.providerId, s.providers.id))
      .where(eq(s.quoteInvites.token, d.token));
    if (!row || row.request.status !== "sent") return { error: "gone" };
    const totalCents = Math.round(d.total * 100);
    await db
      .insert(s.quotes)
      .values({ requestId: row.request.id, providerId: row.invite.providerId, totalCents, dates: d.dates, message: d.message })
      .onConflictDoUpdate({
        target: [s.quotes.requestId, s.quotes.providerId],
        set: { totalCents, dates: d.dates, message: d.message },
      });
    const rl = row.request.locale;
    await sendMails([
      mail("quoteReceivedCustomer", rl, row.request.email, {
        provider: row.provider,
        topic: row.request.topic,
        total: money(totalCents, rl),
        link: siteUrl(`/${rl}/quotes/${row.request.token}`),
      }),
    ]);
  } catch (e) {
    console.error("submitQuote failed", e);
    return { error: "generic", values: echo(fd) };
  }
  refreshQuotePages();
  return { ok: true };
}

/** The customer accepts one quote; the others are declined. */
export async function acceptQuote(_prev: FormState, fd: FormData): Promise<FormState> {
  const token = String(fd.get("token") ?? "");
  const quoteId = Number(fd.get("quoteId"));
  try {
    const result = await db.transaction(async (tx) => {
      const [req] = await tx.select().from(s.quoteRequests).where(eq(s.quoteRequests.token, token));
      if (!req || req.status !== "sent") return null;
      const [q] = await tx
        .select({ q: s.quotes, provider: s.providers })
        .from(s.quotes)
        .innerJoin(s.providers, eq(s.quotes.providerId, s.providers.id))
        .where(and(eq(s.quotes.id, quoteId), eq(s.quotes.requestId, req.id)));
      if (!q) return null;
      await tx.update(s.quotes).set({ status: "declined" }).where(eq(s.quotes.requestId, req.id));
      await tx
        .update(s.quotes)
        .set({ status: "accepted", commissionBps: commissionBps.inCompany })
        .where(eq(s.quotes.id, quoteId));
      await tx.update(s.quoteRequests).set({ status: "accepted" }).where(eq(s.quoteRequests.id, req.id));
      return { req, q };
    });
    if (!result) return { error: "gone" };
    const { req, q } = result;
    const vars = {
      provider: q.provider.name,
      topic: req.topic,
      total: money(q.q.totalCents, req.locale),
      company: req.companyName,
      email: req.email,
      link: siteUrl(`/${req.locale}/quotes/${token}`),
    };
    await sendMails([
      mail("quoteAcceptedCustomer", req.locale, req.email, vars),
      mail("quoteAcceptedProvider", req.locale, q.provider.email, vars),
    ]);
  } catch (e) {
    console.error("acceptQuote failed", e);
    return { error: "generic" };
  }
  refreshQuotePages();
  return { ok: true };
}

/** Quote pages are cached after their first visit; refresh them all when a quote changes. */
function refreshQuotePages() {
  revalidatePath("/[lang]/quotes/[token]", "page");
  revalidatePath("/[lang]/quote-invite/[token]", "page");
}

const applicationSchema = z.object({
  organisation: z.string().trim().min(1).max(200),
  website: z.union([z.literal(""), z.string().trim().url().max(300)]).transform((v) => v || null),
  contactName: z.string().trim().min(1).max(200),
  email: z.string().trim().email().max(200),
  country,
  topics: optional,
  courseCount: z.union([z.literal(""), z.coerce.number().int().min(0).max(100000)]).transform((v) => (v === "" ? null : v)),
  recognitions: optional,
});

export async function createProviderApplication(_prev: FormState, fd: FormData): Promise<FormState> {
  const parsed = applicationSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return invalid(parsed.error, fd);
  try {
    await db.insert(s.providerApplications).values(parsed.data);
  } catch (e) {
    console.error("createProviderApplication failed", e);
    return { error: "generic", values: echo(fd) };
  }
  return { ok: true };
}
