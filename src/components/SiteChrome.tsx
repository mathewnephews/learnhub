import Link from "next/link";
import { Suspense } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { CategoryIcon } from "./Icons";
import { LangSwitch } from "./LangSwitch";

export function Logo({ lang }: { lang: Locale }) {
  return (
    <Link className="logo" href={`/${lang}`}>
      <i aria-hidden="true" />
      <span>
        Upwise<span className="tld">.be</span>
      </span>
    </Link>
  );
}

export function Header({ lang, t }: { lang: Locale; t: Dictionary }) {
  return (
    <header className="top">
      <Logo lang={lang} />
      <nav aria-label="Main">
        <Link href={`/${lang}/courses`}>{t.nav.find}</Link>
        <Link href={`/${lang}/in-company`}>{t.nav.inCompany}</Link>
        <Link href={`/${lang}/partners`}>{t.nav.providers}</Link>
      </nav>
      <Link className="login" href={`/${lang}/login`} aria-label={t.nav.login} title={t.nav.login}>
        <CategoryIcon name="person" />
      </Link>
      <Suspense>
        <LangSwitch current={lang} label={t.nav.language} />
      </Suspense>
      <Link className="btn book" href={`/${lang}/courses`}>
        {t.nav.book}
      </Link>
    </header>
  );
}

export function Footer({ lang, t }: { lang: Locale; t: Dictionary }) {
  return (
    <footer className="site band">
      <div className="wrap cols">
        <div>
          <Logo lang={lang} />
          <p className="small">{t.footer.tagline}</p>
        </div>
        <div>
          <b>{t.footer.companies}</b>
          <Link href={`/${lang}/courses`}>{t.nav.find}</Link>
          <Link href={`/${lang}/in-company`}>{t.nav.inCompany}</Link>
        </div>
        <div>
          <b>{t.footer.providers}</b>
          <Link href={`/${lang}/partners`}>{t.partner.cta}</Link>
          <Link href={`/${lang}/login`}>{t.nav.login}</Link>
        </div>
        <div>
          <b>{t.footer.platform}</b>
          <Link href={`/${lang}#how`}>{t.footer.howItWorks}</Link>
          <Link href={`/${lang}/info/ranking`}>{t.footer.ranking}</Link>
          <Link href={`/${lang}/info/terms`}>{t.footer.terms}</Link>
          <Link href={`/${lang}/info/privacy`}>{t.footer.privacy}</Link>
        </div>
      </div>
    </footer>
  );
}
