import Link from "next/link";
import { AgendaTable } from "@/components/portal/AgendaTable";
import { PortalForm } from "@/components/portal/PortalForm";
import { formTexts } from "@/components/portal/Shell";
import { todayIso } from "@/i18n/format";
import { getProviderAgenda, getProviderOffers } from "@/lib/portal/provider";
import { portalMetadata, portalPage } from "@/lib/portal/page";

export const generateMetadata = portalMetadata((pt) => pt.provider.agenda.title);

export default async function ProviderAgenda({ params }: PageProps<"/[lang]/provider/agenda">) {
  const { lang, viewer, t, pt } = await portalPage(params, "provider");
  const [rows, offers] = await Promise.all([getProviderAgenda(lang, viewer.providerId!), getProviderOffers(lang, viewer.providerId!)]);
  const a = pt.provider.agenda;
  return (
    <>
      <div className="row between">
        <h1>{a.title}</h1>
        <Link className="small" href={`/${lang}/provider/agenda/past`}>
          {a.showPast}
        </Link>
      </div>
      <p className="mute" style={{ margin: 0 }}>{a.lead}</p>
      <details className="panel">
        <summary>{a.addTitle}</summary>
        <PortalForm action="createSession" texts={formTexts(pt)}>
          <label className="field full">
            {a.offer}
            <select name="offerId" defaultValue="">
              <option value="">{pt.provider.courses.pickCourse}</option>
              {offers.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.courseTitle} · {o.city ?? t.common.online}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            {a.date}
            <input name="date" type="date" min={todayIso()} />
          </label>
          <label className="field">
            {a.seats}
            <input name="seats" type="number" min={1} max={500} defaultValue={12} />
          </label>
          <div className="full">
            <button className="btn blue" type="submit">
              {a.add}
            </button>
          </div>
        </PortalForm>
      </details>
      <AgendaTable lang={lang} t={t} pt={pt} rows={rows} editable />
    </>
  );
}
