import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { draftNote, legal, legalPages, type LegalPage } from "@/content/legal";
import { hasLocale } from "@/i18n/config";

export function generateStaticParams() {
  return legalPages.map((page) => ({ page }));
}

export const dynamicParams = false;

const isPage = (p: string): p is LegalPage => (legalPages as readonly string[]).includes(p);

export async function generateMetadata({ params }: PageProps<"/[lang]/info/[page]">): Promise<Metadata> {
  const { lang, page } = await params;
  return hasLocale(lang) && isPage(page) ? { title: legal[lang][page].title } : {};
}

/** Terms, privacy and ranking pages. */
export default async function InfoPage({ params }: PageProps<"/[lang]/info/[page]">) {
  const { lang, page } = await params;
  if (!hasLocale(lang) || !isPage(page)) notFound();
  const doc = legal[lang][page];
  return (
    <section className="band">
      <div className="wrap prose">
        <h1 style={{ fontSize: "clamp(30px,4.4vw,46px)" }}>{doc.title}</h1>
        <p className="alert">{draftNote[lang]}</p>
        <p className="lead" style={{ opacity: 1 }}>{doc.intro}</p>
        {doc.sections.map((s) => (
          <div key={s.h}>
            <h2 style={{ fontSize: 22, marginTop: 28 }}>{s.h}</h2>
            {s.p.map((x) => (
              <p key={x}>{x}</p>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
