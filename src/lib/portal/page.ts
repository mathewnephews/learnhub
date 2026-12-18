import "server-only";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { UserRole } from "@/db/schema";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { getPortalDictionary, type PortalDictionary } from "@/i18n/portal";
import { requireViewer } from "@/lib/auth";

/** Common start of every portal page: language, texts and the logged-in viewer (or a redirect). */
export async function portalPage(params: Promise<{ lang: string }>, role: UserRole) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const viewer = await requireViewer(lang, role);
  return { lang, viewer, t: getDictionary(lang), pt: getPortalDictionary(lang) };
}

/** Page title for a portal page; portal pages are never indexed. */
export function portalMetadata(title: (pt: PortalDictionary) => string) {
  return async ({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> => {
    const { lang } = await params;
    return hasLocale(lang) ? { title: title(getPortalDictionary(lang)), robots: { index: false } } : {};
  };
}
