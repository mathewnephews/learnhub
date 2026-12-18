/**
 * Fills the database with demo categories, providers, courses, offers and sessions.
 * Session dates are generated relative to today so the demo never looks stale.
 *
 *   npm run db:seed          # wipe catalogue tables and re-seed
 */
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as s from "../src/db/schema";

const client = createClient({
  url: process.env.DATABASE_URL ?? "file:./data/learnhub.db",
  authToken: process.env.DATABASE_AUTH_TOKEN || undefined,
});
const db = drizzle(client, { schema: s });

type L3 = [nl: string, fr: string, en: string];

const categories: { id: string; icon: string; name: L3; desc: L3 }[] = [
  { id: "safety", icon: "helmet", name: ["Veiligheid en VCA", "Sécurité et VCA", "Safety and VCA"],
    desc: ["VCA basis, VOL-VCA, werken op hoogte", "VCA de base, VCA cadres, travail en hauteur", "VCA basic, VOL-VCA, working at height"] },
  { id: "machines", icon: "forklift", name: ["Heftruck en machines", "Chariot élévateur et engins", "Forklift and machinery"],
    desc: ["Heftruck, reachtruck, hoogwerker", "Chariot, reach truck, nacelle", "Forklift, reach truck, aerial platform"] },
  { id: "firstaid", icon: "firstaid", name: ["EHBO en BHV", "Premiers secours", "First aid and emergency response"],
    desc: ["Bedrijfshulpverlening, EHBO, AED", "Équipier d'intervention, secourisme, DEA", "Emergency response, first aid, AED"] },
  { id: "leadership", icon: "person", name: ["Leidinggeven", "Management", "Leadership"],
    desc: ["Teamleider, coaching, feedback", "Chef d'équipe, coaching, feedback", "Team lead, coaching, feedback"] },
  { id: "digital", icon: "screen", name: ["IT en digitaal", "IT et digital", "IT and digital"],
    desc: ["Excel, Power BI, cyberveiligheid", "Excel, Power BI, cybersécurité", "Excel, Power BI, cyber awareness"] },
  { id: "languages", icon: "speech", name: ["Talen", "Langues", "Languages"],
    desc: ["Zakelijk Frans, Nederlands, Engels", "Néerlandais, français et anglais des affaires", "Business French, Dutch, English"] },
];

const providers: { slug: string; name: string; country: s.Country; email: string }[] = [
  { slug: "veiligwerk", name: "Veiligwerk Academie", country: "BE", email: "planning@veiligwerk.example" },
  { slug: "liftload", name: "Lift & Load Training", country: "BE", email: "info@liftload.example" },
  { slug: "noord", name: "Noord Opleidingen", country: "NL", email: "inschrijven@noord.example" },
  { slug: "delta", name: "Campus Delta", country: "NL", email: "hello@campusdelta.example" },
  { slug: "helder", name: "Helder Leren", country: "NL", email: "info@helderleren.example" },
  { slug: "formapro", name: "FormaPro Wallonie", country: "BE", email: "contact@formapro.example" },
  { slug: "taalhuis", name: "Taalhuis Pro", country: "BE", email: "info@taalhuis.example" },
];

type OfferSeed = {
  p: string; city: string | null; c: s.Country; f: s.CourseFormat; l: s.TeachLanguage; eur: number;
  /** Weeks from now for each session. */
  w: number[]; seats?: number;
};
type CourseSeed = {
  slug: string; cat: string; title: L3; summary: L3; duration: L3; cert: L3; offers: OfferSeed[];
};

const courses: CourseSeed[] = [
  { slug: "vca-basic", cat: "safety",
    title: ["VCA Basis (B-VCA)", "VCA de base (B-VCA)", "VCA Basic (B-VCA)"],
    summary: [
      "Het basisveiligheidsattest voor operationele medewerkers in bouw, industrie en logistiek. Inclusief officieel examen op dezelfde dag.",
      "L'attestation de sécurité de base pour le personnel opérationnel de la construction, de l'industrie et de la logistique. Examen officiel le jour même.",
      "The basic safety certificate for operational staff in construction, industry and logistics. Includes the official exam on the same day."],
    duration: ["1 dag + examen", "1 jour + examen", "1 day + exam"],
    cert: ["VCA-diploma, 10 jaar geldig", "Diplôme VCA, valable 10 ans", "VCA diploma, valid 10 years"],
    offers: [
      { p: "veiligwerk", city: "Antwerpen", c: "BE", f: "classroom", l: "nl", eur: 215, w: [2, 4, 6] },
      { p: "formapro", city: "Liège", c: "BE", f: "classroom", l: "fr", eur: 225, w: [3, 7] },
      { p: "noord", city: "Rotterdam", c: "NL", f: "classroom", l: "nl", eur: 239, w: [2, 5] },
      { p: "delta", city: null, c: "NL", f: "blended", l: "en", eur: 189, w: [3, 7], seats: 20 },
    ] },
  { slug: "vol-vca", cat: "safety",
    title: ["VOL-VCA voor leidinggevenden", "VCA cadres (VOL-VCA)", "VOL-VCA for supervisors"],
    summary: [
      "Voor ploegbazen en teamleiders die operationeel werk aansturen. Wetgeving, risicoanalyse en het goede voorbeeld geven.",
      "Pour les chefs d'équipe qui encadrent des travaux opérationnels. Législation, analyse de risques et exemplarité.",
      "For team leads and foremen who supervise operational work. Covers legislation, risk analysis and leading by example."],
    duration: ["2 dagen + examen", "2 jours + examen", "2 days + exam"],
    cert: ["VOL-VCA-diploma, 10 jaar geldig", "Diplôme VOL-VCA, valable 10 ans", "VOL-VCA diploma, valid 10 years"],
    offers: [
      { p: "veiligwerk", city: "Gent", c: "BE", f: "classroom", l: "nl", eur: 395, w: [3, 8] },
      { p: "noord", city: "Utrecht", c: "NL", f: "classroom", l: "nl", eur: 425, w: [5] },
    ] },
  { slug: "working-at-height", cat: "safety",
    title: ["Veilig werken op hoogte", "Travail en hauteur en sécurité", "Working safely at height"],
    summary: [
      "Gebruik en controle van valbeveiliging en het opstellen van een reddingsplan, met praktijkoefeningen op een oefentoren.",
      "Utilisation et contrôle des protections antichute et plan de sauvetage, avec exercices pratiques sur une tour d'entraînement.",
      "Harness use, inspection of fall protection and rescue planning, with practical exercises on a training tower."],
    duration: ["1 dag", "1 jour", "1 day"],
    cert: ["Deelnameattest", "Attestation de participation", "Certificate of attendance"],
    offers: [
      { p: "veiligwerk", city: "Antwerpen", c: "BE", f: "classroom", l: "nl", eur: 290, w: [4] },
      { p: "liftload", city: "Eindhoven", c: "NL", f: "classroom", l: "nl", eur: 275, w: [6] },
    ] },
  { slug: "forklift", cat: "machines",
    title: ["Heftruckchauffeur", "Cariste chariot élévateur", "Forklift operator"],
    summary: [
      "Theorie en praktijk voor de frontheftruck, met praktijkexamen. Maximaal 6 deelnemers per instructeur.",
      "Théorie et pratique du chariot frontal, avec examen pratique. Six participants maximum par formateur.",
      "Theory and practice for counterbalance forklifts, with a practical exam. Groups of up to 6 per instructor."],
    duration: ["1 dag", "1 jour", "1 day"],
    cert: ["Heftruckattest, opfrissing na 5 jaar", "Attestation cariste, recyclage après 5 ans", "Forklift certificate, refresh every 5 years"],
    offers: [
      { p: "liftload", city: "Antwerpen", c: "BE", f: "classroom", l: "nl", eur: 325, w: [2, 4, 6], seats: 6 },
      { p: "formapro", city: "Charleroi", c: "BE", f: "classroom", l: "fr", eur: 310, w: [3, 5], seats: 6 },
      { p: "noord", city: "Rotterdam", c: "NL", f: "classroom", l: "nl", eur: 345, w: [3], seats: 6 },
    ] },
  { slug: "reach-truck", cat: "machines",
    title: ["Reachtruckchauffeur", "Cariste reach truck", "Reach truck operator"],
    summary: [
      "Veilig werken met de reachtruck in hoogbouwmagazijnen, lastbehandeling en dagelijkse controle.",
      "Conduite sûre du reach truck en entrepôt à grande hauteur, manutention et contrôle journalier.",
      "Safe operation of reach trucks in high-bay warehouses, load handling and daily inspection."],
    duration: ["1 dag", "1 jour", "1 day"],
    cert: ["Reachtruckattest", "Attestation reach truck", "Reach truck certificate"],
    offers: [
      { p: "liftload", city: "Gent", c: "BE", f: "classroom", l: "nl", eur: 345, w: [5], seats: 6 },
      { p: "liftload", city: "Eindhoven", c: "NL", f: "classroom", l: "en", eur: 365, w: [9], seats: 6 },
    ] },
  { slug: "aerial-work-platform", cat: "machines",
    title: ["Hoogwerker (IPAF)", "Nacelle élévatrice (IPAF)", "Aerial work platform (IPAF)"],
    summary: [
      "Schaarlift en knikarm bedienen volgens de internationale IPAF-norm, met theorie en praktijktest.",
      "Utilisation des nacelles ciseaux et articulées selon la norme internationale IPAF, avec théorie et test pratique.",
      "Scissor and boom lift operation under the international IPAF scheme, with theory and practical test."],
    duration: ["1 dag", "1 jour", "1 day"],
    cert: ["IPAF PAL-kaart, 5 jaar geldig", "Carte IPAF PAL, valable 5 ans", "IPAF PAL card, valid 5 years"],
    offers: [
      { p: "formapro", city: "Bruxelles", c: "BE", f: "classroom", l: "fr", eur: 410, w: [3], seats: 8 },
      { p: "veiligwerk", city: "Antwerpen", c: "BE", f: "classroom", l: "nl", eur: 395, w: [7], seats: 8 },
    ] },
  { slug: "emergency-response", cat: "firstaid",
    title: ["BHV basis", "Équipier de première intervention", "Emergency response basic (BHV)"],
    summary: [
      "Eerste hulp, kleine brandjes blussen en ontruimen voor bedrijfshulpverleners.",
      "Premiers soins, extinction de petits feux et évacuation pour les équipiers d'intervention.",
      "First aid, small fire fighting and evacuation for in-company emergency responders."],
    duration: ["2 dagen", "2 jours", "2 days"],
    cert: ["BHV-certificaat, jaarlijkse herhaling", "Certificat, recyclage annuel", "BHV certificate, refresh yearly"],
    offers: [
      { p: "noord", city: "Utrecht", c: "NL", f: "blended", l: "nl", eur: 265, w: [2, 6] },
      { p: "helder", city: "Rotterdam", c: "NL", f: "classroom", l: "nl", eur: 299, w: [4] },
    ] },
  { slug: "company-first-aid", cat: "firstaid",
    title: ["Bedrijfseerstehulp", "Secouriste en entreprise", "Company first aid"],
    summary: [
      "De wettelijk verplichte opleiding voor aangeduide hulpverleners, inclusief reanimatie en AED.",
      "La formation légalement obligatoire pour les secouristes désignés, y compris RCP et DEA.",
      "The legally required first aid training for designated staff, including CPR and AED."],
    duration: ["4 halve dagen", "4 demi-journées", "4 half days"],
    cert: ["Attest hulpverlener", "Brevet de secouriste", "First aid certificate"],
    offers: [
      { p: "formapro", city: "Bruxelles", c: "BE", f: "classroom", l: "fr", eur: 340, w: [3] },
      { p: "veiligwerk", city: "Gent", c: "BE", f: "classroom", l: "nl", eur: 320, w: [5, 10] },
    ] },
  { slug: "new-team-lead", cat: "leadership",
    title: ["Van collega naar teamleider", "De collègue à chef d'équipe", "From colleague to team lead"],
    summary: [
      "Voor nieuwe teamleiders: verwachtingen stellen, feedback geven en omgaan met weerstand. Oefenen met een trainingsacteur.",
      "Pour les nouveaux chefs d'équipe : fixer des attentes, donner du feedback et gérer les résistances. Mises en situation avec un comédien.",
      "For new team leads: setting expectations, giving feedback and handling resistance. Practice with a training actor."],
    duration: ["3 dagen", "3 jours", "3 days"],
    cert: ["Deelnameattest", "Attestation de participation", "Certificate of attendance"],
    offers: [
      { p: "delta", city: "Gent", c: "BE", f: "classroom", l: "nl", eur: 1150, w: [8], seats: 12 },
      { p: "helder", city: null, c: "NL", f: "online", l: "en", eur: 895, w: [4], seats: 12 },
    ] },
  { slug: "feedback-conversations", cat: "leadership",
    title: ["Feedback en moeilijke gesprekken", "Feedback et conversations difficiles", "Feedback and difficult conversations"],
    summary: [
      "Praktische modellen en rollenspel voor leidinggevenden die gedrag en prestaties moeten bespreken.",
      "Modèles pratiques et jeux de rôle pour managers qui doivent aborder comportement et performance.",
      "Practical models and role play for managers who need to address behaviour and performance."],
    duration: ["1 dag", "1 jour", "1 day"],
    cert: ["Deelnameattest", "Attestation de participation", "Certificate of attendance"],
    offers: [{ p: "helder", city: "Utrecht", c: "NL", f: "classroom", l: "nl", eur: 465, w: [3], seats: 12 }] },
  { slug: "excel-advanced", cat: "digital",
    title: ["Excel gevorderd", "Excel avancé", "Excel advanced"],
    summary: [
      "Draaitabellen, zoekfuncties, Power Query en betrouwbare rapporten bouwen.",
      "Tableaux croisés, fonctions de recherche, Power Query et rapports fiables.",
      "Pivot tables, lookups, Power Query and building reliable reports."],
    duration: ["2 halve dagen", "2 demi-journées", "2 half days"],
    cert: ["Deelnameattest", "Attestation de participation", "Certificate of attendance"],
    offers: [
      { p: "delta", city: null, c: "NL", f: "online", l: "nl", eur: 249, w: [2, 6], seats: 14 },
      { p: "delta", city: null, c: "NL", f: "online", l: "en", eur: 249, w: [4], seats: 14 },
      { p: "formapro", city: null, c: "BE", f: "online", l: "fr", eur: 260, w: [5], seats: 14 },
    ] },
  { slug: "cyber-awareness", cat: "digital",
    title: ["Cyberveiligheid voor medewerkers", "Sensibilisation à la cybersécurité", "Cyber security awareness"],
    summary: [
      "Phishing, wachtwoorden en veilige werkgewoontes, met een live gesimuleerde aanval.",
      "Phishing, mots de passe et bonnes pratiques, avec une attaque simulée en direct.",
      "Phishing, passwords and safe working habits, with a live simulated attack."],
    duration: ["Halve dag", "Demi-journée", "Half day"],
    cert: ["Deelnameattest", "Attestation de participation", "Certificate of attendance"],
    offers: [
      { p: "delta", city: null, c: "NL", f: "online", l: "en", eur: 145, w: [3], seats: 25 },
      { p: "noord", city: "Rotterdam", c: "NL", f: "classroom", l: "nl", eur: 175, w: [5], seats: 15 },
    ] },
  { slug: "business-french", cat: "languages",
    title: ["Zakelijk Frans intensief", "Français des affaires intensif", "Business French intensive"],
    summary: [
      "Intensieve week voor professionals die met Franstalige klanten en collega's werken.",
      "Semaine intensive pour les professionnels en contact avec des clients et collègues francophones.",
      "Intensive week for professionals who deal with French-speaking customers and colleagues."],
    duration: ["5 dagen", "5 jours", "5 days"],
    cert: ["Niveauverklaring (ERK)", "Attestation de niveau (CECR)", "Level statement (CEFR)"],
    offers: [
      { p: "taalhuis", city: "Brussel", c: "BE", f: "classroom", l: "fr", eur: 1290, w: [9], seats: 8 },
      { p: "taalhuis", city: null, c: "BE", f: "online", l: "fr", eur: 990, w: [4], seats: 8 },
    ] },
  { slug: "dutch-at-work", cat: "languages",
    title: ["Nederlands op de werkvloer", "Le néerlandais au travail", "Dutch at work"],
    summary: [
      "Werkplek-Nederlands voor internationale medewerkers, van A2 naar B1.",
      "Néerlandais professionnel pour collaborateurs internationaux et francophones, de A2 à B1.",
      "Workplace Dutch for international staff, from A2 to B1."],
    duration: ["10 avonden", "10 soirées", "10 evenings"],
    cert: ["Niveauverklaring (ERK)", "Attestation de niveau (CECR)", "Level statement (CEFR)"],
    offers: [
      { p: "taalhuis", city: "Antwerpen", c: "BE", f: "classroom", l: "nl", eur: 640, w: [2], seats: 12 },
      { p: "taalhuis", city: null, c: "BE", f: "online", l: "nl", eur: 520, w: [2, 8], seats: 12 },
    ] },
];

/** Date `weeks` weeks from today, moved to the Tuesday of that week, as YYYY-MM-DD. */
function sessionDate(weeks: number, shift: number) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + weeks * 7);
  const day = d.getDay(); // 0 = Sunday
  d.setDate(d.getDate() + ((2 + (shift % 3) - day + 7) % 7)); // Tue, Wed or Thu
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

async function main() {
  // Start from an empty database: this also removes bookings and their participants.
  await db.delete(s.participants);
  await db.delete(s.bookings);
  await db.delete(s.sessions);
  await db.delete(s.offers);
  await db.delete(s.courses);
  await db.delete(s.providers);
  await db.delete(s.categories);

  await db.insert(s.categories).values(
    categories.map((c, i) => ({
      id: c.id, icon: c.icon, sortOrder: i,
      nameNl: c.name[0], nameFr: c.name[1], nameEn: c.name[2],
      descNl: c.desc[0], descFr: c.desc[1], descEn: c.desc[2],
    })),
  );

  const provRows = await db
    .insert(s.providers)
    .values(providers.map((p) => ({ ...p, verified: true })))
    .returning({ id: s.providers.id, slug: s.providers.slug });
  const provId = Object.fromEntries(provRows.map((r) => [r.slug, r.id]));

  let n = 0;
  for (const c of courses) {
    const [course] = await db
      .insert(s.courses)
      .values({
        slug: c.slug, categoryId: c.cat,
        titleNl: c.title[0], titleFr: c.title[1], titleEn: c.title[2],
        summaryNl: c.summary[0], summaryFr: c.summary[1], summaryEn: c.summary[2],
        durationNl: c.duration[0], durationFr: c.duration[1], durationEn: c.duration[2],
        certificateNl: c.cert[0], certificateFr: c.cert[1], certificateEn: c.cert[2],
      })
      .returning({ id: s.courses.id });
    for (const o of c.offers) {
      const [offer] = await db
        .insert(s.offers)
        .values({
          courseId: course.id, providerId: provId[o.p], city: o.city, country: o.c,
          format: o.f, language: o.l, priceCents: o.eur * 100,
        })
        .returning({ id: s.offers.id });
      const total = o.seats ?? 16;
      await db.insert(s.sessions).values(
        o.w.map((w, i) => ({
          offerId: offer.id,
          startDate: sessionDate(w, n + i),
          seatsTotal: total,
          // Some seats already taken so the demo shows realistic availability.
          seatsTaken: Math.min(total - 1, ((n * 7 + i * 5) % total)),
        })),
      );
      n++;
    }
  }
  console.log(`Seeded ${categories.length} categories, ${providers.length} providers, ${courses.length} courses, ${n} offers.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => client.close());
