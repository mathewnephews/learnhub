import type { Locale } from "@/i18n/config";

/*
 * Terms, privacy and ranking pages. These are drafts: have them checked by a lawyer before
 * launch, and fill in the operator's legal details (company name, address, enterprise number).
 */

export const legalPages = ["terms", "privacy", "ranking"] as const;
export type LegalPage = (typeof legalPages)[number];

type Section = { h: string; p: string[] };
type Doc = { title: string; intro: string; sections: Section[] };

/** The company that runs Upwise and invoices bookings. The address is still to be filled in. */
export const OPERATOR = {
  nl: "MCL Opleidingen, [adres], ondernemingsnummer BE 0846.532.757",
  fr: "MCL Opleidingen, [adresse], numéro d'entreprise BE 0846.532.757",
  en: "MCL Opleidingen, [address], enterprise number BE 0846.532.757",
};

export const draftNote: Record<Locale, string> = {
  nl: "Ontwerpversie. Deze tekst wordt nog nagekeken door een jurist en is nog niet van toepassing.",
  fr: "Version provisoire. Ce texte doit encore être vérifié par un juriste et ne s'applique pas encore.",
  en: "Draft. This text is still to be reviewed by a lawyer and does not apply yet.",
};

const nl: Record<LegalPage, Doc> = {
  terms: {
    title: "Gebruiks- en boekingsvoorwaarden",
    intro: `Upwise (upwise.be) is een online platform waarop bedrijven opleidingen van verschillende opleiders zoeken, vergelijken en boeken. Upwise wordt uitgebaat door ${OPERATOR.nl}.`,
    sections: [
      {
        h: "1. Wie is wie",
        p: [
          "De opleider is de verkoper van de opleiding. Hij is verantwoordelijk voor de inhoud, de kwaliteit, de lesgevers, de locatie en de attesten van zijn opleidingen.",
          "Upwise is een tussenpersoon. We tonen het aanbod van zelfstandige opleiders, geven je boeking en je gegevens door aan de opleider en volgen de boeking op. Upwise organiseert de opleidingen van andere opleiders niet zelf.",
          "MCL Opleidingen factureert je boeking en int de betaling, ook voor opleidingen van andere opleiders. Je krijgt dus één factuur, van MCL Opleidingen.",
          "Bij elke aanbieding staat welke opleider de opleiding geeft.",
        ],
      },
      {
        h: "2. Boeken",
        p: [
          "Een boeking is een bindende bestelling bij de opleider zodra je ze bevestigt. Je ontvangt een boekingsnummer en een bevestiging per e-mail.",
          "Staat er bij een aanbieding \"prijs op aanvraag\", dan is je boeking een aanvraag. De opleider bevestigt de prijs voor de boeking definitief wordt.",
          "Alle prijzen zijn per deelnemer en exclusief btw, tenzij anders vermeld.",
        ],
      },
      {
        h: "3. Annuleren en wijzigen",
        p: [
          "Annuleren of een deelnemer vervangen kan volgens de voorwaarden van de opleider, zoals vermeld bij de boeking. Neem hiervoor contact op met Upwise of met de opleider en vermeld je boekingsnummer.",
          "Als een opleider een sessie annuleert, krijg je een andere datum aangeboden of wordt wat je al betaalde terugbetaald.",
        ],
      },
      {
        h: "4. Incompany-aanvragen",
        p: [
          "Een incompany-aanvraag is vrijblijvend. We sturen ze naar opleiders die passen bij het onderwerp en de regio. Pas als je een offerte aanvaardt, komt er een overeenkomst met die opleider.",
        ],
      },
      {
        h: "5. Opleiders op het platform",
        p: [
          "We controleren elke opleider en de erkenningen die hij opgeeft voor zijn aanbod online komt. Voor opleiders gelden aparte partnervoorwaarden.",
        ],
      },
      {
        h: "6. Aansprakelijkheid",
        p: [
          "We doen ons best om het aanbod juist en actueel te tonen, maar de opleider blijft verantwoordelijk voor zijn gegevens en zijn opleidingen. Upwise is niet aansprakelijk voor de uitvoering van een opleiding, behalve bij opzet of grove fout.",
        ],
      },
      {
        h: "7. Toepasselijk recht",
        p: ["Op deze voorwaarden is het Belgisch recht van toepassing. Geschillen worden voorgelegd aan de bevoegde rechtbanken van [arrondissement]."],
      },
    ],
  },
  privacy: {
    title: "Privacyverklaring",
    intro: `Deze verklaring legt uit welke persoonsgegevens Upwise verwerkt en waarom. De verwerkingsverantwoordelijke is ${OPERATOR.nl}.`,
    sections: [
      {
        h: "Welke gegevens",
        p: [
          "Bij een boeking: bedrijfsnaam, btw-nummer, naam, e-mailadres en telefoonnummer van de contactpersoon, en de namen van de deelnemers.",
          "Bij een incompany-aanvraag of een partneraanvraag: de gegevens die je in het formulier invult.",
          "We gebruiken één functionele cookie om je taalkeuze te onthouden. We gebruiken geen advertentiecookies.",
        ],
      },
      {
        h: "Waarvoor",
        p: [
          "Om je boeking of aanvraag uit te voeren en op te volgen (uitvoering van een overeenkomst).",
          "Om het platform te beheren, te beveiligen en te verbeteren (gerechtvaardigd belang).",
          "Om te voldoen aan wettelijke verplichtingen, zoals de boekhouding.",
        ],
      },
      {
        h: "Met wie we gegevens delen",
        p: [
          "Met de opleider van de opleiding die je boekt of de opleiders die je incompany-aanvraag ontvangen. Zij gebruiken de gegevens om de opleiding te organiseren en attesten uit te reiken.",
          "Met onze IT-leveranciers (hosting, e-mail), die alleen in onze opdracht werken.",
          "We verkopen je gegevens nooit.",
        ],
      },
      {
        h: "Hoelang",
        p: ["Boekingsgegevens bewaren we zolang de wet dat vraagt voor de boekhouding (7 jaar). Aanvragen die niet tot een boeking leiden, verwijderen we na 2 jaar."],
      },
      {
        h: "Je rechten",
        p: [
          "Je kunt je gegevens inkijken, laten verbeteren of laten wissen, en je kunt bezwaar maken tegen een verwerking. Mail ons via [e-mailadres].",
          "Ben je niet tevreden, dan kun je klacht indienen bij de Gegevensbeschermingsautoriteit (www.gegevensbeschermingsautoriteit.be).",
        ],
      },
    ],
  },
  ranking: {
    title: "Hoe we aanbiedingen rangschikken",
    intro: "Upwise is een onafhankelijk platform. Zo bepalen we de volgorde waarin opleidingen en aanbiedingen verschijnen.",
    sections: [
      {
        h: "Zoekresultaten",
        p: [
          "Standaard staan opleidingen gerangschikt op de eerstvolgende datum met vrije plaatsen. Je kunt ook sorteren op naam, of op prijs zodra opleiders prijzen tonen.",
          "Filters (categorie, regio, stad, taal, vorm, datum) bepalen alleen welke opleidingen je ziet, niet hun volgorde.",
        ],
      },
      {
        h: "Aanbiedingen van één opleiding",
        p: ["Op de pagina van een opleiding staan aanbiedingen met een prijs eerst, van laag naar hoog, daarna die met prijs op aanvraag. Bij gelijke prijs bepaalt de plaats de volgorde, alfabetisch."],
      },
      {
        h: "Betaalde zichtbaarheid",
        p: [
          "Een opleider kan niet betalen om hoger te staan zonder dat je het ziet. Aanbiedingen die betaalde zichtbaarheid hebben, dragen altijd het label \"Gesponsord\".",
          "MCL Opleidingen baat Upwise uit en biedt ook zelf opleidingen aan. Voor zijn eigen aanbod gelden dezelfde regels: het krijgt geen verborgen voorrang.",
        ],
      },
      {
        h: "Wie verkoopt",
        p: ["Bij elke aanbieding staat de naam van de opleider. De opleider is de verkoper van de opleiding; Upwise is de tussenpersoon en MCL Opleidingen factureert. Meer daarover lees je in de gebruiks- en boekingsvoorwaarden."],
      },
    ],
  },
};

const fr: Record<LegalPage, Doc> = {
  terms: {
    title: "Conditions d'utilisation et de réservation",
    intro: `Upwise (upwise.be) est une plateforme en ligne sur laquelle les entreprises cherchent, comparent et réservent des formations de plusieurs organismes. Upwise est exploitée par ${OPERATOR.fr}.`,
    sections: [
      {
        h: "1. Qui fait quoi",
        p: [
          "L'organisme de formation est le vendeur de la formation. Il est responsable du contenu, de la qualité, des formateurs, du lieu et des attestations de ses formations.",
          "Upwise est un intermédiaire. Nous présentons l'offre d'organismes indépendants, transmettons votre réservation et vos données à l'organisme et assurons le suivi. Upwise n'organise pas elle-même les formations d'autres organismes.",
          "MCL Opleidingen facture votre réservation et encaisse le paiement, y compris pour les formations d'autres organismes. Vous recevez donc une seule facture, de MCL Opleidingen.",
          "Chaque offre indique quel organisme donne la formation.",
        ],
      },
      {
        h: "2. Réserver",
        p: [
          "Une réservation est une commande ferme auprès de l'organisme dès que vous la confirmez. Vous recevez un numéro de réservation et une confirmation par e-mail.",
          "Si une offre indique « prix sur demande », votre réservation est une demande. L'organisme confirme le prix avant que la réservation ne devienne définitive.",
          "Tous les prix s'entendent par participant et hors TVA, sauf mention contraire.",
        ],
      },
      {
        h: "3. Annuler et modifier",
        p: [
          "Vous pouvez annuler ou remplacer un participant selon les conditions de l'organisme, indiquées lors de la réservation. Contactez Upwise ou l'organisme en mentionnant votre numéro de réservation.",
          "Si un organisme annule une session, une autre date vous est proposée ou les montants déjà payés vous sont remboursés.",
        ],
      },
      {
        h: "4. Demandes en entreprise",
        p: ["Une demande de formation en entreprise est sans engagement. Nous la transmettons aux organismes qui correspondent au thème et à la région. Un contrat avec un organisme n'existe qu'après acceptation de son offre."],
      },
      {
        h: "5. Organismes sur la plateforme",
        p: ["Nous vérifions chaque organisme et les agréments qu'il déclare avant la mise en ligne de son offre. Des conditions partenaires distinctes s'appliquent aux organismes."],
      },
      {
        h: "6. Responsabilité",
        p: ["Nous veillons à présenter une offre exacte et à jour, mais l'organisme reste responsable de ses données et de ses formations. Upwise n'est pas responsable de l'exécution d'une formation, sauf en cas de dol ou de faute grave."],
      },
      {
        h: "7. Droit applicable",
        p: ["Ces conditions sont régies par le droit belge. Les litiges sont soumis aux tribunaux compétents de [arrondissement]."],
      },
    ],
  },
  privacy: {
    title: "Déclaration de confidentialité",
    intro: `Cette déclaration explique quelles données personnelles Upwise traite et pourquoi. Le responsable du traitement est ${OPERATOR.fr}.`,
    sections: [
      {
        h: "Quelles données",
        p: [
          "Lors d'une réservation : nom de l'entreprise, numéro de TVA, nom, adresse e-mail et téléphone de la personne de contact, et noms des participants.",
          "Lors d'une demande en entreprise ou d'une demande de partenariat : les données saisies dans le formulaire.",
          "Nous utilisons un seul cookie fonctionnel pour retenir votre choix de langue. Nous n'utilisons pas de cookies publicitaires.",
        ],
      },
      {
        h: "Pourquoi",
        p: [
          "Pour exécuter et suivre votre réservation ou votre demande (exécution d'un contrat).",
          "Pour gérer, sécuriser et améliorer la plateforme (intérêt légitime).",
          "Pour respecter nos obligations légales, comme la comptabilité.",
        ],
      },
      {
        h: "Avec qui nous partageons vos données",
        p: [
          "Avec l'organisme de la formation réservée ou les organismes qui reçoivent votre demande en entreprise. Ils utilisent ces données pour organiser la formation et délivrer les attestations.",
          "Avec nos fournisseurs informatiques (hébergement, e-mail), qui agissent uniquement pour notre compte.",
          "Nous ne vendons jamais vos données.",
        ],
      },
      {
        h: "Durée de conservation",
        p: ["Nous conservons les données de réservation aussi longtemps que la loi l'exige pour la comptabilité (7 ans). Les demandes qui n'aboutissent pas à une réservation sont supprimées après 2 ans."],
      },
      {
        h: "Vos droits",
        p: [
          "Vous pouvez consulter, faire rectifier ou faire effacer vos données, et vous opposer à un traitement. Écrivez-nous à [adresse e-mail].",
          "Si vous n'êtes pas satisfait, vous pouvez introduire une plainte auprès de l'Autorité de protection des données (www.autoriteprotectiondonnees.be).",
        ],
      },
    ],
  },
  ranking: {
    title: "Comment nous classons les offres",
    intro: "Upwise est une plateforme indépendante. Voici comment nous déterminons l'ordre des formations et des offres.",
    sections: [
      {
        h: "Résultats de recherche",
        p: [
          "Par défaut, les formations sont classées par prochaine date avec des places libres. Vous pouvez aussi trier par nom, ou par prix dès que les organismes affichent des prix.",
          "Les filtres (catégorie, région, ville, langue, format, date) déterminent seulement quelles formations vous voyez, pas leur ordre.",
        ],
      },
      {
        h: "Offres d'une même formation",
        p: ["Sur la page d'une formation, les offres avec un prix viennent en premier, du moins cher au plus cher, puis celles à prix sur demande. À prix égal, l'ordre suit le lieu, par ordre alphabétique."],
      },
      {
        h: "Visibilité payante",
        p: [
          "Un organisme ne peut pas payer pour être mieux classé sans que vous le voyiez. Les offres avec une visibilité payante portent toujours la mention « Sponsorisé ».",
          "MCL Opleidingen exploite Upwise et propose aussi ses propres formations. Les mêmes règles s'appliquent à son offre : elle ne reçoit aucune priorité cachée.",
        ],
      },
      {
        h: "Qui vend",
        p: ["Chaque offre indique le nom de l'organisme. L'organisme est le vendeur de la formation ; Upwise est l'intermédiaire et MCL Opleidingen facture. Plus de détails dans les conditions d'utilisation et de réservation."],
      },
    ],
  },
};

const en: Record<LegalPage, Doc> = {
  terms: {
    title: "Terms of use and booking",
    intro: `Upwise (upwise.be) is an online platform where companies search, compare and book training from several providers. Upwise is operated by ${OPERATOR.en}.`,
    sections: [
      {
        h: "1. Who does what",
        p: [
          "The training provider is the seller of the course. It is responsible for the content, quality, trainers, venue and certificates of its courses.",
          "Upwise is an intermediary. We show the offers of independent providers, pass your booking and details to the provider and follow up the booking. Upwise does not run other providers' courses itself.",
          "MCL Opleidingen invoices your booking and collects the payment, also for courses of other providers. So you get one invoice, from MCL Opleidingen.",
          "Every offer shows which provider gives the course.",
        ],
      },
      {
        h: "2. Booking",
        p: [
          "A booking is a binding order with the provider once you confirm it. You get a booking reference and a confirmation by e-mail.",
          "If an offer says \"price on request\", your booking is a request. The provider confirms the price before the booking becomes final.",
          "All prices are per participant and exclude VAT, unless stated otherwise.",
        ],
      },
      {
        h: "3. Cancelling and changes",
        p: [
          "You can cancel or replace a participant under the provider's terms, as shown when you book. Contact Upwise or the provider and quote your booking reference.",
          "If a provider cancels a session, you are offered another date or refunded what you already paid.",
        ],
      },
      {
        h: "4. In-company requests",
        p: ["An in-company request is free and without obligation. We send it to providers that match the topic and region. A contract with a provider only exists once you accept its quote."],
      },
      {
        h: "5. Providers on the platform",
        p: ["We check every provider and the recognitions it states before its offers go online. Separate partner terms apply to providers."],
      },
      {
        h: "6. Liability",
        p: ["We do our best to show accurate and current offers, but the provider remains responsible for its data and its courses. Upwise is not liable for how a course is delivered, except in case of intent or gross negligence."],
      },
      {
        h: "7. Applicable law",
        p: ["These terms are governed by Belgian law. Disputes go to the competent courts of [district]."],
      },
    ],
  },
  privacy: {
    title: "Privacy statement",
    intro: `This statement explains which personal data Upwise processes and why. The data controller is ${OPERATOR.en}.`,
    sections: [
      {
        h: "What data",
        p: [
          "For a booking: company name, VAT number, the contact person's name, e-mail and phone number, and the participants' names.",
          "For an in-company request or a partner application: the details you enter in the form.",
          "We use one functional cookie to remember your language. We use no advertising cookies.",
        ],
      },
      {
        h: "What for",
        p: [
          "To carry out and follow up your booking or request (performance of a contract).",
          "To run, secure and improve the platform (legitimate interest).",
          "To meet legal obligations, such as bookkeeping.",
        ],
      },
      {
        h: "Who we share it with",
        p: [
          "The provider of the course you book, or the providers that receive your in-company request. They use the data to organise the course and issue certificates.",
          "Our IT suppliers (hosting, e-mail), who act only on our behalf.",
          "We never sell your data.",
        ],
      },
      {
        h: "How long",
        p: ["We keep booking data as long as the law requires for bookkeeping (7 years). Requests that don't lead to a booking are deleted after 2 years."],
      },
      {
        h: "Your rights",
        p: [
          "You can access, correct or delete your data, and object to processing. E-mail us at [e-mail address].",
          "If you are not satisfied, you can complain to the Belgian Data Protection Authority (www.dataprotectionauthority.be).",
        ],
      },
    ],
  },
  ranking: {
    title: "How we rank offers",
    intro: "Upwise is an independent platform. This is how we decide the order of courses and offers.",
    sections: [
      {
        h: "Search results",
        p: [
          "By default, courses are ranked by the next date with free seats. You can also sort by name, or by price once providers show prices.",
          "Filters (category, region, city, language, format, date) only decide which courses you see, not their order.",
        ],
      },
      {
        h: "Offers for one course",
        p: ["On a course page, offers with a price come first, from lowest to highest, followed by offers with price on request. With equal prices, the place decides the order, alphabetically."],
      },
      {
        h: "Paid visibility",
        p: [
          "A provider cannot pay to rank higher without you seeing it. Offers with paid visibility always carry a \"Sponsored\" label.",
          "MCL Opleidingen runs Upwise and also offers its own courses. The same rules apply to its offers: they get no hidden priority.",
        ],
      },
      {
        h: "Who sells",
        p: ["Every offer shows the provider's name. The provider is the seller of the course; Upwise is the intermediary and MCL Opleidingen invoices. See the terms of use and booking for more."],
      },
    ],
  },
};

export const legal: Record<Locale, Record<LegalPage, Doc>> = { nl, fr, en };
