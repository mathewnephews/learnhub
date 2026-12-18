import type { Country, Region } from "@/db/schema";

/**
 * Countries the site is open in. Upwise starts in Belgium; add "NL" here to show the
 * Netherlands again in search and forms.
 */
export const activeCountries: Country[] = ["BE"];

/** Belgian regions in the order the region filter shows them. */
export const regions: Region[] = ["flanders", "brussels", "wallonia"];

/** Belgian province (as training calendars write it) to region. */
export const provinceRegion: Record<string, Region> = {
  Antwerpen: "flanders",
  Limburg: "flanders",
  "Oost-Vlaanderen": "flanders",
  "West-Vlaanderen": "flanders",
  "Vlaams-Brabant": "flanders",
  Brussel: "brussels",
  Bruxelles: "brussels",
  "Brabant wallon": "wallonia",
  "Waals-Brabant": "wallonia",
  Hainaut: "wallonia",
  Henegouwen: "wallonia",
  Liège: "wallonia",
  Luik: "wallonia",
  Luxembourg: "wallonia",
  Luxemburg: "wallonia",
  Namur: "wallonia",
  Namen: "wallonia",
};
