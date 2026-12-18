/**
 * Demo accounts and example data for the three portals. Run after `npm run db:seed`:
 *
 *   npm run db:seed:demo
 *
 * Everything here is made up and marked as an example: the company "Voorbeeld NV", its
 * employees, its bookings and prices, the invoices and the complaint. Upcoming example
 * bookings add their own seats to a session, so the free seats on the public site stay
 * the same as on MCL's calendar.
 *
 * Demo logins (the login link is shown on screen in test mode):
 *   admin@example.com     Upwise admin (MCL Opleidingen)
 *   opleider@example.com  provider portal of MCL Opleidingen
 *   hr@example.com        company portal of Voorbeeld NV
 */
import { createClient } from "@libsql/client";
import { and, asc, eq, gte, like } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";
import * as s from "../src/db/schema";

const client = createClient({
  url: process.env.DATABASE_URL ?? "file:./data/upwise.db",
  authToken: process.env.DATABASE_AUTH_TOKEN || undefined,
});
const db = drizzle(client, { schema: s });

const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Brussels" }).format(new Date());
const shift = (days: number, from = today) => {
  const [y, m, d] = from.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
};

async function firstOffer(titleLike: string) {
  const [r] = await db
    .select({ offer: s.offers })
    .from(s.offers)
    .innerJoin(s.courses, eq(s.offers.courseId, s.courses.id))
    .where(like(s.courses.titleNl, titleLike))
    .orderBy(asc(s.offers.id))
    .limit(1);
  if (!r) throw new Error(`No offer for ${titleLike}`);
  return r.offer;
}

async function main() {
  const [mcl] = await db.select().from(s.providers).where(eq(s.providers.slug, "mcl-opleidingen"));
  if (!mcl) throw new Error("Run npm run db:seed first.");

  await db
    .update(s.providers)
    .set({ plan: "pro", planStatus: "trial", trialEndsOn: shift(90), vatNumber: "BE 0846.532.757", city: "Hasselt" })
    .where(eq(s.providers.id, mcl.id));

  const [company] = await db
    .insert(s.companies)
    .values({ name: "Voorbeeld NV (demo)", vatNumber: "BE 0123.456.789", address: "Voorbeeldstraat 1, 3500 Hasselt", invoiceEmail: "hr@example.com" })
    .returning();

  await db.insert(s.users).values([
    { email: "admin@example.com", name: "Upwise beheer (demo)", role: "admin" },
    { email: "opleider@example.com", name: "MCL planning (demo)", role: "provider", providerId: mcl.id },
    { email: "hr@example.com", name: "An Peeters (demo)", role: "company", companyId: company.id },
  ]);

  const staff = await db
    .insert(s.employees)
    .values(
      [
        ["Jan Janssens", "Magazijnier"],
        ["Sofie Maes", "Teamleider logistiek"],
        ["Ahmed El Amrani", "Heftruckchauffeur"],
        ["Lisa Claes", "Preventieadviseur"],
        ["Tom Willems", "Elektrotechnicus"],
        ["Marie Dubois", "Technicienne"],
      ].map(([fullName, jobTitle]) => ({ companyId: company.id, fullName, jobTitle })),
    )
    .returning();
  const emp = (name: string) => staff.find((e) => e.fullName === name)!;

  // Example bookings: two in the past (training history), two upcoming.
  const plan = [
    { titleLike: "VCA Basis", days: -120, price: 19500, people: ["Jan Janssens", "Ahmed El Amrani", "Sofie Maes"], paid: true },
    { titleLike: "EHBO Basis Hulpverlener%", days: -45, price: 24000, people: ["Lisa Claes"], paid: false },
    { titleLike: "Heftruck 1 daagse", days: 0, price: 16500, people: ["Ahmed El Amrani", "Jan Janssens"], paid: false },
    { titleLike: "BA4%", days: 0, price: null, people: ["Tom Willems", "Marie Dubois"], paid: false },
  ];
  const bookingIds: number[] = [];
  let n = 0;
  for (const b of plan) {
    const offer = await firstOffer(b.titleLike);
    let sessionId: number;
    if (b.days < 0) {
      const [sess] = await db
        .insert(s.sessions)
        .values({ offerId: offer.id, startDate: shift(b.days), seatsTotal: 12, seatsTaken: b.people.length })
        .returning();
      sessionId = sess.id;
    } else {
      const [sess] = await db
        .select()
        .from(s.sessions)
        .where(and(eq(s.sessions.offerId, offer.id), gte(s.sessions.startDate, shift(7))))
        .orderBy(asc(s.sessions.startDate))
        .limit(1);
      if (!sess) continue;
      await db
        .update(s.sessions)
        .set({ seatsTotal: sess.seatsTotal + b.people.length, seatsTaken: sess.seatsTaken + b.people.length })
        .where(eq(s.sessions.id, sess.id));
      sessionId = sess.id;
    }
    const [booking] = await db
      .insert(s.bookings)
      .values({
        reference: `LH-DEMO${++n}`,
        sessionId,
        companyName: company.name,
        vatNumber: company.vatNumber,
        contactName: "An Peeters",
        email: "hr@example.com",
        seats: b.people.length,
        unitPriceCents: b.price,
        vatRateBps: 2100,
        locale: "nl",
        companyId: company.id,
        commissionBps: mcl.commissionBps,
        paymentStatus: b.paid ? "paid" : "none",
        paymentId: b.paid ? `test_LH-DEMO${n}` : null,
        createdAt: `${shift(b.days < 0 ? b.days - 30 : -10)} 09:30:00`,
      })
      .returning();
    bookingIds.push(booking.id);
    await db.insert(s.participants).values(b.people.map((p) => ({ bookingId: booking.id, fullName: p, employeeId: emp(p).id })));
  }

  // Invoices from MCL for the two past bookings: one paid online, one still open.
  const year = today.slice(0, 4);
  await db.insert(s.invoices).values([
    {
      number: `UP-${year}-0001`, bookingId: bookingIds[0], companyId: company.id, customerName: company.name, customerVat: company.vatNumber,
      customerEmail: "hr@example.com", description: "VCA Basis · 3 × € 195 · LH-DEMO1", netCents: 58500, vatRateBps: 2100, vatCents: 12285,
      issueDate: shift(-150), dueDate: shift(-120), status: "paid", paidAt: shift(-150),
    },
    {
      number: `UP-${year}-0002`, bookingId: bookingIds[1], companyId: company.id, customerName: company.name, customerVat: company.vatNumber,
      customerEmail: "hr@example.com", description: "EHBO Basis Hulpverlener (16u) · 1 × € 240 · LH-DEMO2", netCents: 24000, vatRateBps: 2100, vatCents: 5040,
      issueDate: shift(-40), dueDate: shift(-10), status: "open",
    },
  ]);

  await db.insert(s.providerDocuments).values([
    { providerId: mcl.id, kind: "recognition", title: "Erkenning VCA-examencentrum (voorbeeld)", validUntil: shift(400), status: "approved", reviewedAt: shift(-20) },
    { providerId: mcl.id, kind: "insurance", title: "Polis beroepsaansprakelijkheid 2027 (voorbeeld)", validUntil: shift(365), status: "pending" },
  ]);

  await db.insert(s.complaints).values({
    companyId: company.id, bookingId: bookingIds[1], providerId: mcl.id, email: "hr@example.com",
    subject: "Attest nog niet ontvangen (voorbeeld)",
    body: "Onze preventieadviseur volgde de opleiding EHBO, maar we hebben het attest nog niet ontvangen.",
  });

  await db.insert(s.providerApplications).values({
    organisation: "Veiligheidsacademie Voorbeeld (demo)", website: "https://example.com", contactName: "Pieter Demo",
    email: "info@example.com", country: "BE", topics: "VCA, werken op hoogte", courseCount: 12, recognitions: "VCA-examencentrum",
  });

  const [req] = await db
    .insert(s.quoteRequests)
    .values({
      topic: "Heftruck 1 daagse", participants: 6, period: "voorjaar", postcode: "3500", country: "BE", language: "nl",
      companyName: company.name, email: "hr@example.com", token: "demo-request", locale: "nl", status: "sent", companyId: company.id,
    })
    .returning();
  await db.insert(s.quoteInvites).values({ requestId: req.id, providerId: mcl.id, token: "demo-invite" });

  console.log("Seeded demo accounts: admin@example.com, opleider@example.com, hr@example.com");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => client.close());
