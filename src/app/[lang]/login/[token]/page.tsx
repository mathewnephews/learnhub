import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PortalForm } from "@/components/portal/PortalForm";
import { formTexts } from "@/components/portal/Shell";
import { hasLocale } from "@/i18n/config";
import { getPortalDictionary } from "@/i18n/portal";
import { isDemo } from "@/lib/auth";

/** The static demo needs one page here; real login links have a private token. */
export function generateStaticParams() {
  return isDemo ? [{ token: "demo" }] : [];
}

export async function generateMetadata({ params }: PageProps<"/[lang]/login/[token]">): Promise<Metadata> {
  const { lang } = await params;
  return hasLocale(lang) ? { title: getPortalDictionary(lang).login.confirmTitle, robots: { index: false } } : {};
}

/**
 * Opening the e-mailed link shows a button instead of logging in right away, so mail
 * scanners that open links can't use up the one-time token.
 */
export default async function ConfirmLogin({ params }: PageProps<"/[lang]/login/[token]">) {
  const { lang, token } = await params;
  if (!hasLocale(lang)) notFound();
  const pt = getPortalDictionary(lang);
  const l = pt.login;
  const texts = { ...formTexts(pt), errors: { ...pt.common.errors, gone: l.expired } };
  return (
    <section className="band">
      <div className="wrap centered">
        <h1>{l.confirmTitle}</h1>
        <p>{l.confirmLead}</p>
        <PortalForm action="confirmLogin" texts={texts} className="inline">
          <input type="hidden" name="lang" value={lang} />
          <input type="hidden" name="token" value={token} />
          <button className="btn blue" type="submit">
            {l.confirm}
          </button>
        </PortalForm>
        <Link className="small" href={`/${lang}/login`}>
          {l.again}
        </Link>
      </div>
    </section>
  );
}
