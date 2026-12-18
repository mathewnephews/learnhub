import type { Locale } from "@/i18n/config";
import { fill } from "@/i18n/format";

/*
 * Plain-text e-mails per site language. {placeholders} are filled by `mail()`.
 */
const templates = {
  quoteRequestCustomer: {
    nl: ["Je incompany-aanvraag: {topic}", "Bedankt voor je aanvraag voor {topic} ({participants} deelnemers).\n\nWe hebben ze naar {count} opleider(s) gestuurd. Zodra er offertes zijn, vind je ze hier en kun je ze vergelijken:\n{link}\n\nUpwise"],
    fr: ["Votre demande en entreprise : {topic}", "Merci pour votre demande pour {topic} ({participants} participants).\n\nNous l'avons envoyée à {count} organisme(s). Dès que des offres arrivent, vous pouvez les comparer ici :\n{link}\n\nUpwise"],
    en: ["Your in-company request: {topic}", "Thank you for your request for {topic} ({participants} participants).\n\nWe sent it to {count} provider(s). Once quotes come in, you can compare them here:\n{link}\n\nUpwise"],
  },
  quoteInviteProvider: {
    nl: ["Nieuwe incompany-aanvraag: {topic}", "Hallo {provider},\n\n{company} zoekt een incompany-opleiding: {topic}, {participants} deelnemers, postcode {postcode}, periode: {period}.\n\nBekijk de aanvraag en stuur je offerte via deze link:\n{link}\n\nUpwise"],
    fr: ["Nouvelle demande en entreprise : {topic}", "Bonjour {provider},\n\n{company} cherche une formation en entreprise : {topic}, {participants} participants, code postal {postcode}, période : {period}.\n\nConsultez la demande et envoyez votre offre via ce lien :\n{link}\n\nUpwise"],
    en: ["New in-company request: {topic}", "Hello {provider},\n\n{company} is looking for in-company training: {topic}, {participants} participants, postcode {postcode}, period: {period}.\n\nSee the request and send your quote here:\n{link}\n\nUpwise"],
  },
  quoteReceivedCustomer: {
    nl: ["Nieuwe offerte van {provider}", "{provider} stuurde een offerte voor {topic}: {total} excl. btw.\n\nVergelijk alle offertes en kies er een:\n{link}\n\nUpwise"],
    fr: ["Nouvelle offre de {provider}", "{provider} a envoyé une offre pour {topic} : {total} HTVA.\n\nComparez toutes les offres et choisissez-en une :\n{link}\n\nUpwise"],
    en: ["New quote from {provider}", "{provider} sent a quote for {topic}: {total} excl. VAT.\n\nCompare all quotes and pick one:\n{link}\n\nUpwise"],
  },
  quoteAcceptedProvider: {
    nl: ["Je offerte is aanvaard: {topic}", "Goed nieuws, {provider}: {company} aanvaardde je offerte voor {topic} ({total} excl. btw).\n\nNeem contact op om de details af te spreken: {email}\n\nUpwise"],
    fr: ["Votre offre est acceptée : {topic}", "Bonne nouvelle, {provider} : {company} a accepté votre offre pour {topic} ({total} HTVA).\n\nContactez le client pour convenir des détails : {email}\n\nUpwise"],
    en: ["Your quote was accepted: {topic}", "Good news, {provider}: {company} accepted your quote for {topic} ({total} excl. VAT).\n\nGet in touch to agree the details: {email}\n\nUpwise"],
  },
  quoteAcceptedCustomer: {
    nl: ["Je koos {provider} voor {topic}", "Je aanvaardde de offerte van {provider} voor {topic} ({total} excl. btw). De opleider neemt contact met je op om de details af te spreken.\n\n{link}\n\nUpwise"],
    fr: ["Vous avez choisi {provider} pour {topic}", "Vous avez accepté l'offre de {provider} pour {topic} ({total} HTVA). L'organisme vous contactera pour convenir des détails.\n\n{link}\n\nUpwise"],
    en: ["You chose {provider} for {topic}", "You accepted the quote from {provider} for {topic} ({total} excl. VAT). The provider will contact you to agree the details.\n\n{link}\n\nUpwise"],
  },
  bookingCustomer: {
    nl: ["Boeking {reference}: {course}", "Bedankt voor je boeking.\n\n{course} bij {provider}\n{date}, {place}\nDeelnemers: {participants}\nPrijs: {price}\n\nBoekingsnummer: {reference}\n{link}\n\nUpwise"],
    fr: ["Réservation {reference} : {course}", "Merci pour votre réservation.\n\n{course} chez {provider}\n{date}, {place}\nParticipants : {participants}\nPrix : {price}\n\nNuméro de réservation : {reference}\n{link}\n\nUpwise"],
    en: ["Booking {reference}: {course}", "Thank you for your booking.\n\n{course} at {provider}\n{date}, {place}\nParticipants: {participants}\nPrice: {price}\n\nBooking reference: {reference}\n{link}\n\nUpwise"],
  },
  bookingProvider: {
    nl: ["Nieuwe boeking {reference}: {course}", "Nieuwe boeking via Upwise.\n\n{course}, {date}, {place}\nBedrijf: {company}\nContact: {contact}, {email}\nDeelnemers: {participants}\nPrijs: {price}\n\nBoekingsnummer: {reference}\n\nUpwise"],
    fr: ["Nouvelle réservation {reference} : {course}", "Nouvelle réservation via Upwise.\n\n{course}, {date}, {place}\nEntreprise : {company}\nContact : {contact}, {email}\nParticipants : {participants}\nPrix : {price}\n\nNuméro de réservation : {reference}\n\nUpwise"],
    en: ["New booking {reference}: {course}", "New booking through Upwise.\n\n{course}, {date}, {place}\nCompany: {company}\nContact: {contact}, {email}\nParticipants: {participants}\nPrice: {price}\n\nBooking reference: {reference}\n\nUpwise"],
  },
  loginLink: {
    nl: ["Je loginlink voor Upwise", "Hallo {name},\n\nKlik op deze link om in te loggen op Upwise. De link werkt één keer en blijft 30 minuten geldig:\n{link}\n\nHeb je dit niet gevraagd? Dan kun je deze mail negeren.\n\nUpwise"],
    fr: ["Votre lien de connexion Upwise", "Bonjour {name},\n\nCliquez sur ce lien pour vous connecter à Upwise. Il fonctionne une seule fois et reste valable 30 minutes :\n{link}\n\nVous n'avez rien demandé ? Ignorez simplement ce message.\n\nUpwise"],
    en: ["Your Upwise login link", "Hello {name},\n\nClick this link to log in to Upwise. It works once and stays valid for 30 minutes:\n{link}\n\nDidn't ask for this? You can ignore this e-mail.\n\nUpwise"],
  },
  accountInvite: {
    nl: ["Je account op Upwise", "Hallo {name},\n\nEr is een account voor je aangemaakt op Upwise, het opleidingsplatform van MCL Opleidingen. Log in met deze link (één keer geldig, 30 minuten):\n{link}\n\nDaarna vraag je altijd een nieuwe link aan op de loginpagina.\n\nUpwise"],
    fr: ["Votre compte Upwise", "Bonjour {name},\n\nUn compte a été créé pour vous sur Upwise, la plateforme de formation de MCL Opleidingen. Connectez-vous avec ce lien (valable une fois, 30 minutes) :\n{link}\n\nEnsuite, demandez un nouveau lien sur la page de connexion.\n\nUpwise"],
    en: ["Your Upwise account", "Hello {name},\n\nAn account was created for you on Upwise, the training platform run by MCL Opleidingen. Log in with this link (valid once, 30 minutes):\n{link}\n\nAfter that, ask for a new link on the login page.\n\nUpwise"],
  },
  invoiceIssued: {
    nl: ["Factuur {number} van MCL Opleidingen (Upwise)", "Hallo,\n\nIn je account staat factuur {number} voor {total} incl. btw.\n{link}\n\nMCL Opleidingen, voor Upwise"],
    fr: ["Facture {number} de MCL Opleidingen (Upwise)", "Bonjour,\n\nLa facture {number} de {total} TVAC est disponible dans votre compte.\n{link}\n\nMCL Opleidingen, pour Upwise"],
    en: ["Invoice {number} from MCL Opleidingen (Upwise)", "Hello,\n\nInvoice {number} for {total} incl. VAT is available in your account.\n{link}\n\nMCL Opleidingen, for Upwise"],
  },
  complaintNew: {
    nl: ["Nieuwe klacht: {subject}", "Er is een nieuwe klacht binnengekomen: {subject}\n\n{link}\n\nUpwise"],
    fr: ["Nouvelle plainte : {subject}", "Une nouvelle plainte est arrivée : {subject}\n\n{link}\n\nUpwise"],
    en: ["New complaint: {subject}", "A new complaint came in: {subject}\n\n{link}\n\nUpwise"],
  },
  complaintAnswered: {
    nl: ["Antwoord op je melding: {subject}", "Hallo,\n\nWe hebben je melding \"{subject}\" bekeken:\n\n{response}\n\n{link}\n\nUpwise"],
    fr: ["Réponse à votre signalement : {subject}", "Bonjour,\n\nNous avons examiné votre signalement « {subject} » :\n\n{response}\n\n{link}\n\nUpwise"],
    en: ["Reply to your report: {subject}", "Hello,\n\nWe looked into your report \"{subject}\":\n\n{response}\n\n{link}\n\nUpwise"],
  },
} satisfies Record<string, Record<Locale, [subject: string, body: string]>>;

export type Template = keyof typeof templates;

/** Builds a mail from a template in the given language. */
export function mail(name: Template, lang: Locale, to: string, vars: Record<string, string | number>) {
  const [subject, body] = templates[name][lang];
  return { to, subject: fill(subject, vars), body: fill(body, vars) };
}
