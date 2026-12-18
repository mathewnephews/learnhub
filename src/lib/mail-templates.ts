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
} satisfies Record<string, Record<Locale, [subject: string, body: string]>>;

export type Template = keyof typeof templates;

/** Builds a mail from a template in the given language. */
export function mail(name: Template, lang: Locale, to: string, vars: Record<string, string | number>) {
  const [subject, body] = templates[name][lang];
  return { to, subject: fill(subject, vars), body: fill(body, vars) };
}
