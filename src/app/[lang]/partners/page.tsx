import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PartnerForm } from "@/components/LeadForms";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

export async function generateMetadata({ params }: PageProps<"/[lang]/partners">): Promise<Metadata> {
  const { lang } = await params;
  return hasLocale(lang) ? { title: getDictionary(lang).nav.providers } : {};
}

export default async function Partners({ params }: PageProps<"/[lang]/partners">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  const p = t.partner;
  return (
    <>
      <section className="band blueband">
        <div className="wrap split">
          <div>
            <h1>{p.title}</h1>
            <p className="lead">{p.lead}</p>
            <a className="btn" href="#apply">{p.cta}</a>
          </div>
          <div className="facts" style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 20 }}>
            {p.facts.map(([b, s]) => (
              <div key={s}><b>{b}</b><span>{s}</span></div>
            ))}
          </div>
        </div>
      </section>
      <section className="band">
        <div className="wrap">
          <h2>{p.benefitsTitle}</h2>
          <div className="grid">
            {p.benefits.map(([h, d]) => (
              <div className="card" key={h}>
                <h3>{h}</h3>
                <p className="mute">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="band paleband" id="apply">
        <div className="wrap">
          <h2>{p.formTitle}</h2>
          <PartnerForm t={{ partner: p, common: t.common, errors: t.errors, booking: t.booking, demo: t.demo }} />
        </div>
      </section>
    </>
  );
}
