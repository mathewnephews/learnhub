import "server-only";
import type { Locale } from "../config";
import en from "./en";
import fr from "./fr";
import nl from "./nl";

const dictionaries = { nl, fr, en };

export const getDictionary = (lang: Locale) => dictionaries[lang];
export type { Dictionary } from "./en";
