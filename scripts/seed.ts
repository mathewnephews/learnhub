/**
 * Fills the database with the training calendar of MCL Opleidingen (seed/mcl.json).
 * Refresh that file with `npm run import:mcl`.
 *
 *   npm run db:seed          # wipe the catalogue and bookings, then load seed/mcl.json
 *
 * The calendar lists courses, dates, places and free seats, but no prices or descriptions.
 * Offers are therefore saved without a price ("price on request"), and each course gets a
 * short description of its category.
 */
import { readFileSync } from "node:fs";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as s from "../src/db/schema";
import type { McCourse } from "./import-mcl";

const client = createClient({
  url: process.env.DATABASE_URL ?? "file:./data/learnhub.db",
  authToken: process.env.DATABASE_AUTH_TOKEN || undefined,
});
const db = drizzle(client, { schema: s });

type L3 = [nl: string, fr: string, en: string];

/** MCL's categories, keyed by the name on their calendar. */
const categories: Record<string, { id: string; icon: string; name: L3; desc: L3; summary: L3 }> = {
  "Code 95": {
    id: "code-95", icon: "truck",
    name: ["Code 95", "Code 95", "Code 95"],
    desc: ["Nascholing voor beroepschauffeurs", "Formation continue des chauffeurs professionnels", "Continuing training for professional drivers"],
    summary: [
      "Erkende Code 95-module voor beroepschauffeurs. Telt mee voor de verplichte nascholing van 35 uur per 5 jaar.",
      "Module Code 95 agréé pour chauffeurs professionnels. Compte pour la formation continue obligatoire de 35 heures par 5 ans.",
      "Approved Code 95 module for professional drivers. Counts towards the mandatory 35 hours of training every 5 years.",
    ],
  },
  ADR: {
    id: "adr", icon: "hazard",
    name: ["ADR", "ADR", "ADR"],
    desc: ["Vervoer van gevaarlijke goederen", "Transport de marchandises dangereuses", "Transport of dangerous goods"],
    summary: [
      "Opleiding voor chauffeurs die gevaarlijke goederen over de weg vervoeren (ADR).",
      "Formation pour les chauffeurs qui transportent des marchandises dangereuses par route (ADR).",
      "Training for drivers who carry dangerous goods by road (ADR).",
    ],
  },
  "Intern transport": {
    id: "internal-transport", icon: "forklift",
    name: ["Intern transport", "Transport interne", "Internal transport"],
    desc: ["Heftruck, reachtruck, hoogwerker, rolbrug", "Chariot élévateur, reach truck, nacelle, pont roulant", "Forklift, reach truck, aerial platform, overhead crane"],
    summary: [
      "Praktijkgerichte opleiding om veilig en efficiënt met deze machine te werken.",
      "Formation pratique pour travailler avec cet engin en toute sécurité et efficacement.",
      "Hands-on training to operate this machine safely and efficiently.",
    ],
  },
  Lasopleidingen: {
    id: "welding", icon: "flame",
    name: ["Lasopleidingen", "Soudage", "Welding"],
    desc: ["Elektro-, zadel- en stuiklassen van PE", "Soudage PE par électrofusion et bout à bout", "Electrofusion, saddle and butt welding of PE"],
    summary: [
      "Lasopleiding voor PE-leidingen, met toestel en hulpmiddelen van het opleidingscentrum.",
      "Formation au soudage de conduites PE, avec le matériel du centre de formation.",
      "Welding course for PE pipes, using the training centre's equipment.",
    ],
  },
  Veiligheid: {
    id: "safety", icon: "helmet",
    name: ["Veiligheid", "Sécurité", "Safety"],
    desc: ["VCA, EHBO, BA4/BA5, werken op hoogte", "VCA, secourisme, BA4/BA5, travail en hauteur", "VCA, first aid, BA4/BA5, working at height"],
    summary: [
      "Opleiding rond veiligheid en welzijn op het werk.",
      "Formation sur la sécurité et le bien-être au travail.",
      "Training on safety and well-being at work.",
    ],
  },
};

const provider = {
  slug: "mcl-opleidingen",
  name: "MCL Opleidingen",
  country: "BE" as const,
  website: "https://mclopleidingen.be",
  email: "michel@mclopleidingen.be",
};

/** Courses taught in French have a French title on MCL's calendar. */
const isFrench = (t: string) =>
  /^(Chariot|Nacelle|Pont Roulant|Arrimage|Temps de|Situation d|Conduite|Code de la route|Premiers Secours)/i.test(t);

/** Duration when the title or the category tells it, else null. */
function duration(title: string, category: string): L3 | null {
  const days = /(\d)[ -]?daagse/i.exec(title)?.[1] ?? /(\d) jours?/i.exec(title)?.[1];
  if (days) {
    const n = Number(days);
    return [`${n} ${n === 1 ? "dag" : "dagen"}`, `${n} ${n === 1 ? "jour" : "jours"}`, `${n} ${n === 1 ? "day" : "days"}`];
  }
  const hours = /\((\d+)u\)/.exec(title)?.[1];
  if (hours) return [`${hours} uur`, `${hours} heures`, `${hours} hours`];
  if (category === "Code 95") return ["7 uur", "7 heures", "7 hours"];
  return null;
}

function certificate(title: string, category: string): L3 | null {
  if (category === "Code 95") return ["Attest Code 95 (7 uur)", "Attestation Code 95 (7 heures)", "Code 95 certificate (7 hours)"];
  if (/^VCA (Basis|VOL)/.test(title)) return ["VCA-diploma, 10 jaar geldig", "Diplôme VCA, valable 10 ans", "VCA diploma, valid 10 years"];
  return null;
}

const slugify = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " en ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);

async function main() {
  const data = JSON.parse(readFileSync("seed/mcl.json", "utf8")) as { importedAt: string; courses: McCourse[] };

  // Start from an empty database: this also removes bookings and their participants.
  await db.delete(s.participants);
  await db.delete(s.bookings);
  await db.delete(s.sessions);
  await db.delete(s.offers);
  await db.delete(s.courses);
  await db.delete(s.providers);
  await db.delete(s.categories);

  await db.insert(s.categories).values(
    Object.values(categories).map((c, i) => ({
      id: c.id, icon: c.icon, sortOrder: i,
      nameNl: c.name[0], nameFr: c.name[1], nameEn: c.name[2],
      descNl: c.desc[0], descFr: c.desc[1], descEn: c.desc[2],
    })),
  );
  const [prov] = await db.insert(s.providers).values({ ...provider, verified: true }).returning({ id: s.providers.id });

  const slugs = new Set<string>();
  let offerCount = 0;
  let sessionCount = 0;
  for (const c of data.courses) {
    const cat = categories[c.category];
    if (!cat) {
      console.warn(`Skipped "${c.title}": unknown category "${c.category}"`);
      continue;
    }
    let slug = slugify(c.title);
    for (let i = 2; slugs.has(slug); i++) slug = `${slugify(c.title)}-${i}`;
    slugs.add(slug);
    const dur = duration(c.title, c.category);
    const cert = certificate(c.title, c.category);
    const [course] = await db
      .insert(s.courses)
      .values({
        slug, categoryId: cat.id, code: c.code,
        // Course names are the provider's own and stay the same in every language.
        titleNl: c.title, titleFr: c.title, titleEn: c.title,
        summaryNl: cat.summary[0], summaryFr: cat.summary[1], summaryEn: cat.summary[2],
        durationNl: dur?.[0], durationFr: dur?.[1], durationEn: dur?.[2],
        certificateNl: cert?.[0], certificateFr: cert?.[1], certificateEn: cert?.[2],
      })
      .returning({ id: s.courses.id });

    // One offer per city, with that city's dates.
    const byCity = new Map<string, McCourse["sessions"]>();
    for (const x of c.sessions) byCity.set(x.city, [...(byCity.get(x.city) ?? []), x]);
    for (const [city, list] of byCity) {
      const [offer] = await db
        .insert(s.offers)
        .values({
          courseId: course.id, providerId: prov.id, city, country: "BE",
          format: "classroom", language: isFrench(c.title) ? "fr" : "nl", priceCents: null,
        })
        .returning({ id: s.offers.id });
      // The calendar shows free seats only, not the group size.
      await db.insert(s.sessions).values(
        list.map((x) => ({ offerId: offer.id, startDate: x.date, seatsTotal: x.seatsLeft, seatsTaken: 0, externalId: x.registrationId })),
      );
      offerCount++;
      sessionCount += list.length;
    }
  }
  console.log(
    `Seeded MCL Opleidingen (calendar of ${data.importedAt}): ${slugs.size} courses, ${offerCount} offers, ${sessionCount} dates.`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => client.close());
