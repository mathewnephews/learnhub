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
import { commissionBps } from "../src/lib/commercial";
import { provinceRegion } from "../src/lib/markets";
import type { McCourse } from "./import-mcl";

const client = createClient({
  url: process.env.DATABASE_URL ?? "file:./data/upwise.db",
  authToken: process.env.DATABASE_AUTH_TOKEN || undefined,
});
const db = drizzle(client, { schema: s });

type L3 = [nl: string, fr: string, en: string];

type Category = { id: string; icon: string; name: L3; desc: L3; summary: L3; audience: L3 };

/**
 * Upwise categories. Safety comes first (the business plan's nine domains); the list ends
 * with broader topics, so the catalogue can grow beyond safety. Order = order on the site.
 */
const categories: Category[] = [
  {
    id: "internal-transport", icon: "forklift",
    name: ["Intern transport", "Transport interne", "Internal transport"],
    desc: ["Heftruck, reachtruck, stapelaar, rolbrug", "Chariot élévateur, reach truck, gerbeur, pont roulant", "Forklift, reach truck, stacker, overhead crane"],
    audience: ["Magazijnmedewerkers, logistiek personeel en iedereen die heftruck, reachtruck, stapelaar of rolbrug bedient.", "Magasiniers, personnel logistique et toute personne qui conduit un chariot, un reach truck, un gerbeur ou un pont roulant.", "Warehouse and logistics staff and anyone who operates a forklift, reach truck, stacker or overhead crane."],
    summary: [
      "Praktijkgerichte opleiding om veilig en efficiënt met deze machine te werken.",
      "Formation pratique pour travailler avec cet engin en toute sécurité et efficacement.",
      "Hands-on training to operate this machine safely and efficiently.",
    ],
  },
  {
    id: "working-at-height", icon: "lift",
    name: ["Werken op hoogte", "Travail en hauteur", "Working at height"],
    desc: ["Hoogwerker, stellingbouw, valbeveiliging", "Nacelle, échafaudage, protection antichute", "Aerial platform, scaffolding, fall protection"],
    audience: ["Medewerkers die op hoogte werken of een hoogwerker of steiger gebruiken.", "Personnes qui travaillent en hauteur ou utilisent une nacelle ou un échafaudage.", "Staff who work at height or use an aerial platform or scaffold."],
    summary: [
      "Opleiding om veilig op hoogte te werken, met hoogwerker of steiger.",
      "Formation pour travailler en hauteur en sécurité, en nacelle ou sur échafaudage.",
      "Training to work safely at height, on an aerial platform or scaffold.",
    ],
  },
  {
    id: "construction-machinery", icon: "excavator",
    name: ["Bouwmachines", "Engins de chantier", "Construction machinery"],
    desc: ["Minigraver, graafmachine, wiellader, verreiker", "Mini-pelle, pelleteuse, chargeuse, télescopique", "Mini excavator, excavator, wheel loader, telehandler"],
    audience: ["Machinisten en bouwvakkers die met bouwmachines werken.", "Conducteurs d'engins et ouvriers du bâtiment.", "Machine operators and construction workers."],
    summary: [
      "Praktijkopleiding om veilig met bouwmachines te werken.",
      "Formation pratique pour travailler en sécurité avec des engins de chantier.",
      "Hands-on training to operate construction machinery safely.",
    ],
  },
  {
    id: "electrical-safety", icon: "bolt",
    name: ["Elektrische veiligheid", "Sécurité électrique", "Electrical safety"],
    desc: ["BA4, BA5 en elektrische risico's", "BA4, BA5 et risques électriques", "BA4, BA5 and electrical risks"],
    audience: ["Technici en medewerkers die aan of in de buurt van elektrische installaties werken.", "Techniciens et personnes travaillant sur ou à proximité d'installations électriques.", "Technicians and staff working on or near electrical installations."],
    summary: [
      "Opleiding rond elektrische risico's, als basis voor een bevoegdheidsverklaring BA4 of BA5.",
      "Formation aux risques électriques, comme base pour une habilitation BA4 ou BA5.",
      "Training on electrical risks, as the basis for a BA4 or BA5 authorisation.",
    ],
  },
  {
    id: "general-safety", icon: "helmet",
    name: ["Algemene veiligheid", "Sécurité générale", "General safety"],
    desc: ["VCA Basis, VCA VOL, arbeidsveiligheid", "VCA Base, VCA VOL, sécurité au travail", "VCA Basic, VCA VOL, workplace safety"],
    audience: ["Medewerkers en leidinggevenden in bouw, industrie en techniek.", "Ouvriers et cadres de la construction, de l'industrie et de la technique.", "Workers and supervisors in construction, industry and technical services."],
    summary: [
      "Opleiding rond veiligheid en welzijn op het werk.",
      "Formation sur la sécurité et le bien-être au travail.",
      "Training on safety and well-being at work.",
    ],
  },
  {
    id: "first-aid-fire", icon: "firstaid",
    name: ["EHBO en brandveiligheid", "Secourisme et incendie", "First aid and fire safety"],
    desc: ["Eerste hulp, hulpverlener, brandbestrijding", "Premiers secours, secouriste, lutte incendie", "First aid, first aider, firefighting"],
    audience: ["Medewerkers die hulpverlener of lid van het interventieteam worden.", "Personnes qui deviennent secouristes ou membres de l'équipe d'intervention.", "Staff who become first aiders or join the emergency team."],
    summary: [
      "Leer correct reageren bij een ongeval of brand op het werk.",
      "Apprenez à réagir correctement en cas d'accident ou d'incendie au travail.",
      "Learn to respond correctly to an accident or fire at work.",
    ],
  },
  {
    id: "transport", icon: "truck",
    name: ["Transport", "Transport", "Transport"],
    desc: ["Code 95, ADR, ladingzekering", "Code 95, ADR, arrimage", "Code 95, ADR, load securing"],
    audience: ["Beroepschauffeurs van vrachtwagens en bussen.", "Chauffeurs professionnels de camions et d'autocars.", "Professional truck and bus drivers."],
    summary: [
      "Opleiding voor beroepschauffeurs.",
      "Formation pour chauffeurs professionnels.",
      "Training for professional drivers.",
    ],
  },
  {
    id: "hazardous-substances", icon: "hazard",
    name: ["Gevaarlijke stoffen", "Substances dangereuses", "Hazardous substances"],
    desc: ["Asbest en chemische risico's", "Amiante et risques chimiques", "Asbestos and chemical risks"],
    audience: ["Medewerkers die met asbest of chemische stoffen in contact komen.", "Personnes en contact avec l'amiante ou des substances chimiques.", "Staff who come into contact with asbestos or chemicals."],
    summary: [
      "Opleiding om veilig te werken met asbest en andere gevaarlijke stoffen.",
      "Formation pour travailler en sécurité avec l'amiante et d'autres substances dangereuses.",
      "Training to work safely with asbestos and other hazardous substances.",
    ],
  },
  {
    id: "specialised-safety", icon: "mask",
    name: ["Gespecialiseerde veiligheid", "Sécurité spécialisée", "Specialised safety"],
    desc: ["Besloten ruimten, ademhalingsbescherming", "Espaces confinés, protection respiratoire", "Confined spaces, respiratory protection"],
    audience: ["Medewerkers die in besloten ruimten of met adembescherming werken.", "Personnes travaillant en espace confiné ou avec une protection respiratoire.", "Staff who work in confined spaces or with breathing apparatus."],
    summary: [
      "Opleiding voor werken met verhoogd risico, zoals in besloten ruimten of met adembescherming.",
      "Formation pour les travaux à risque accru, comme en espace confiné ou avec protection respiratoire.",
      "Training for higher-risk work, such as in confined spaces or with breathing apparatus.",
    ],
  },
  {
    id: "technical", icon: "flame",
    name: ["Techniek en lassen", "Technique et soudage", "Technical and welding"],
    desc: ["Lassen van PE-leidingen en technische vakken", "Soudage de conduites PE et métiers techniques", "PE pipe welding and technical skills"],
    audience: ["Technici en installateurs.", "Techniciens et installateurs.", "Technicians and installers."],
    summary: [
      "Technische vakopleiding met toestellen en hulpmiddelen van het opleidingscentrum.",
      "Formation technique avec le matériel du centre de formation.",
      "Technical course using the training centre's equipment.",
    ],
  },
  {
    id: "personal-development", icon: "person",
    name: ["Persoonlijke ontwikkeling", "Développement personnel", "Personal development"],
    desc: ["Communicatie, weerbaarheid, lesgeven", "Communication, résilience, formation de formateurs", "Communication, resilience, training skills"],
    audience: ["Medewerkers, leidinggevenden en HR.", "Collaborateurs, cadres et RH.", "Employees, managers and HR."],
    summary: [
      "Opleiding rond communicatie, samenwerken en persoonlijke groei op het werk.",
      "Formation sur la communication, la collaboration et le développement personnel au travail.",
      "Training on communication, teamwork and personal growth at work.",
    ],
  },
];

/** Course descriptions that are more precise than the category's, keyed by MCL category. */
const summaryByMclCategory: Record<string, L3> = {
  "Code 95": [
    "Erkende Code 95-module voor beroepschauffeurs. Telt mee voor de verplichte nascholing van 35 uur per 5 jaar.",
    "Module Code 95 agréé pour chauffeurs professionnels. Compte pour la formation continue obligatoire de 35 heures par 5 ans.",
    "Approved Code 95 module for professional drivers. Counts towards the mandatory 35 hours of training every 5 years.",
  ],
  ADR: [
    "Opleiding voor chauffeurs die gevaarlijke goederen over de weg vervoeren (ADR).",
    "Formation pour les chauffeurs qui transportent des marchandises dangereuses par route (ADR).",
    "Training for drivers who carry dangerous goods by road (ADR).",
  ],
};

/** Entry requirements we know for sure, keyed by MCL category. */
const requirementsByMclCategory: Record<string, L3> = {
  "Code 95": ["Rijbewijs C, C1, D of D1", "Permis C, C1, D ou D1", "Driving licence C, C1, D or D1"],
};

/** Picks the Upwise category for an MCL course from its title and MCL's own category. */
function categoryOf(title: string, mclCategory: string): string | undefined {
  const rules: [RegExp, string][] = [
    [/hoogwerker|nacelle|werken op hoogte|steiger|stelling/i, "working-at-height"],
    [/human skills|act voor hr|train the trainer/i, "personal-development"],
    [/asbest verwijderen/i, "hazardous-substances"],
    [/besloten ruimte|adembescherming/i, "specialised-safety"],
    [/\bBA[45]\b/, "electrical-safety"],
    [/EHBO Basis|EHBO Bijscholing|brandblus/i, "first-aid-fire"],
    [/graafmachine|graver|wiellader|verreiker|pelle/i, "construction-machinery"],
  ];
  for (const [re, id] of rules) if (re.test(title) && !(mclCategory === "Code 95")) return id;
  return (
    {
      "Code 95": "transport",
      ADR: "transport",
      "Intern transport": "internal-transport",
      Lasopleidingen: "technical",
      Veiligheid: /aanslaan van lasten/i.test(title) ? "internal-transport" : "general-safety",
    } as Record<string, string>
  )[mclCategory];
}

const provider = {
  slug: "mcl-opleidingen",
  name: "MCL Opleidingen",
  country: "BE" as const,
  website: "https://mclopleidingen.be",
  email: "michel@mclopleidingen.be",
  commissionBps: commissionBps.open,
  aboutNl:
    "Erkende opleidingen in heftruck, veiligheid, EHBO en Code 95. Praktijkgericht, met instructeurs die de werkvloer kennen, op hun eigen locaties of bij jou in het bedrijf.",
  aboutFr:
    "Formations agréées en chariot élévateur, sécurité, secourisme et Code 95. Axées sur la pratique, avec des formateurs qui connaissent le terrain, dans leurs centres ou dans votre entreprise.",
  aboutEn:
    "Approved training in forklifts, safety, first aid and Code 95. Hands-on, with instructors who know the shop floor, at their own sites or at your company.",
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

  // Start from an empty database: this also removes bookings, accounts and portal data.
  await db.delete(s.userSessions);
  await db.delete(s.loginTokens);
  await db.delete(s.users);
  await db.delete(s.invoices);
  await db.delete(s.complaints);
  await db.delete(s.providerDocuments);
  await db.delete(s.quotes);
  await db.delete(s.quoteInvites);
  await db.delete(s.quoteRequests);
  await db.delete(s.participants);
  await db.delete(s.bookings);
  await db.delete(s.sessions);
  await db.delete(s.offers);
  await db.delete(s.courses);
  await db.delete(s.providers);
  await db.delete(s.categories);
  await db.delete(s.employees);
  await db.delete(s.companies);
  await db.delete(s.providerApplications);

  await db.insert(s.categories).values(
    categories.map((c, i) => ({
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
    const catId = categoryOf(c.title, c.category);
    const cat = categories.find((x) => x.id === catId);
    if (!cat) {
      console.warn(`Skipped "${c.title}": unknown category "${c.category}"`);
      continue;
    }
    let slug = slugify(c.title);
    for (let i = 2; slugs.has(slug); i++) slug = `${slugify(c.title)}-${i}`;
    slugs.add(slug);
    const summary = summaryByMclCategory[c.category] ?? cat.summary;
    const req = requirementsByMclCategory[c.category];
    const dur = duration(c.title, c.category);
    const cert = certificate(c.title, c.category);
    const [course] = await db
      .insert(s.courses)
      .values({
        slug, categoryId: cat.id, code: c.code,
        // Course names are the provider's own and stay the same in every language.
        titleNl: c.title, titleFr: c.title, titleEn: c.title,
        summaryNl: summary[0], summaryFr: summary[1], summaryEn: summary[2],
        durationNl: dur?.[0], durationFr: dur?.[1], durationEn: dur?.[2],
        certificateNl: cert?.[0], certificateFr: cert?.[1], certificateEn: cert?.[2],
        audienceNl: cat.audience[0], audienceFr: cat.audience[1], audienceEn: cat.audience[2],
        requirementsNl: req?.[0], requirementsFr: req?.[1], requirementsEn: req?.[2],
      })
      .returning({ id: s.courses.id });

    // One offer per city, with that city's dates.
    const byCity = new Map<string, McCourse["sessions"]>();
    for (const x of c.sessions) byCity.set(x.city, [...(byCity.get(x.city) ?? []), x]);
    for (const [city, list] of byCity) {
      const [offer] = await db
        .insert(s.offers)
        .values({
          courseId: course.id, providerId: prov.id, city, country: "BE", region: provinceRegion[list[0].region] ?? null,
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
