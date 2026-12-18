import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { LoginForm } from "@/components/portal/LoginForm";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { getPortalDictionary } from "@/i18n/portal";
import { getViewer, isDemo, portalPath, showLoginLinkOnScreen } from "@/lib/auth";

export async function generateMetadata({ params }: PageProps<"/[lang]/login">): Promise<Metadata> {
  const { lang } = await params;
  return hasLocale(lang) ? { title: getPortalDictionary(lang).login.title, robots: { index: false } } : {};
}

/** Demo addresses from scripts/seed-demo.ts, offered on the login page in test mode only. */
const demoAccounts = ["admin@example.com", "opleider@example.com", "hr@example.com"];

export default async function LoginPage({ params }: PageProps<"/[lang]/login">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const pt = getPortalDictionary(lang);
  const l = pt.login;

  if (isDemo) {
    // The static demo has no server: show each portal with example data instead of a login.
    return (
      <section className="band">
        <div className="wrap" style={{ display: "grid", gap: 18 }}>
          <h1>{l.demoTitle}</h1>
          <p className="mute" style={{ maxWidth: "40em" }}>{l.demoLead}</p>
          <div className="grid">
            {(["company", "provider", "admin"] as const).map((role) => (
              <Link key={role} className="card" href={`/${lang}/${portalPath[role]}`}>
                <h3>{l.portals[role]}</h3>
                <p className="mute small" style={{ margin: 0 }}>{l.portalLeads[role]}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>
    );
  }

  const viewer = await getViewer();
  if (viewer) redirect(`/${lang}/${portalPath[viewer.role]}`);
  const testMode = showLoginLinkOnScreen();

  return (
    <section className="band">
      <div className="wrap" style={{ display: "grid", gap: 18 }}>
        <h1>{l.title}</h1>
        <p style={{ maxWidth: "36em" }}>{l.lead}</p>
        <LoginForm
          lang={lang}
          presets={testMode ? demoAccounts : []}
          t={{ email: l.email, send: l.send, sent: l.sent, testLink: l.testLink, invalid: pt.common.errors.invalid, generic: pt.common.errors.generic }}
        />
        {testMode && (
          <div className="panel" style={{ maxWidth: 520 }}>
            <b>{l.demoAccountsTitle}</b>
            <p className="small mute" style={{ margin: 0 }}>{l.demoAccountsLead}</p>
            <ul className="small" style={{ margin: 0 }}>
              {(["admin", "provider", "company"] as const).map((role, i) => (
                <li key={role}>
                  <code>{demoAccounts[i]}</code>: {l.portals[role]}
                </li>
              ))}
            </ul>
          </div>
        )}
        <p className="small mute" style={{ maxWidth: "36em" }}>
          {l.noAccount} <Link href={`/${lang}/partners`}>{getDictionary(lang).partner.cta}</Link>
        </p>
      </div>
    </section>
  );
}
