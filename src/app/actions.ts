"use server";

import { randomBytes } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema as s } from "@/db";
import { hasLocale, type Locale } from "@/i18n/config";
import { vatRateBps } from "@/lib/catalog";

export type FormState = {
  ok?: boolean;
  error?: "invalid" | "seats" | "gone" | "generic";
  fields?: string[];
  /** Set by the static demo, where nothing is saved. */
  demo?: boolean;
  /** What the user typed, so the form can show it again after an error. */
  values?: Record<string, string>;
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

  let reference: string;
  try {
    reference = await db.transaction(async (tx) => {
      const [row] = await tx
        .select({ offer: s.offers, session: s.sessions })
        .from(s.sessions)
        .innerJoin(s.offers, eq(s.sessions.offerId, s.offers.id))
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
        })
        .returning({ id: s.bookings.id });
      await tx.insert(s.participants).values(d.participants.map((fullName) => ({ bookingId: booking.id, fullName })));
      return ref;
    });
  } catch (e) {
    if (e instanceof BookingError) return { error: e.code, values: echo(fd) };
    console.error("createBooking failed", e);
    return { error: "generic", values: echo(fd) };
  }
  // TODO: send confirmation e-mails to the customer and the provider.
  // Seats changed: refresh the cached catalogue pages in every language.
  revalidatePath("/[lang]", "layout");
  redirect(`/${lang}/bookings/${reference}`);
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

export async function createQuoteRequest(_prev: FormState, fd: FormData): Promise<FormState> {
  const parsed = quoteSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return invalid(parsed.error, fd);
  try {
    await db.insert(s.quoteRequests).values(parsed.data);
  } catch (e) {
    console.error("createQuoteRequest failed", e);
    return { error: "generic", values: echo(fd) };
  }
  // TODO: notify matching providers.
  return { ok: true };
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
