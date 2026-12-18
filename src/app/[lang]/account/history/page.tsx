import { PortalForm } from "@/components/portal/PortalForm";
import { formTexts } from "@/components/portal/Shell";
import { day } from "@/i18n/format";
import { getTrainingHistory } from "@/lib/portal/company";
import { portalMetadata, portalPage } from "@/lib/portal/page";

export const generateMetadata = portalMetadata((pt) => pt.company.history.title);

export default async function CompanyHistory({ params }: PageProps<"/[lang]/account/history">) {
  const { lang, viewer, pt } = await portalPage(params, "company");
  const people = await getTrainingHistory(lang, viewer.companyId!);
  const h = pt.company.history;
  return (
    <>
      <h1>{h.title}</h1>
      <p className="mute" style={{ margin: 0, maxWidth: "48em" }}>{h.lead}</p>
      {people.length === 0 ? (
        <p className="mute">{h.none}</p>
      ) : (
        <div className="tblwrap">
          <table className="tbl">
            <thead>
              <tr>
                <th>{pt.common.name}</th>
                <th>{pt.common.course}</th>
              </tr>
            </thead>
            <tbody>
              {people.map((p) => (
                <tr key={p.id}>
                  <td>
                    <b>{p.fullName}</b>
                    {p.jobTitle && <div className="small mute">{p.jobTitle}</div>}
                    {!p.active && <div className="small mute">{pt.company.employees.inactive}</div>}
                  </td>
                  <td>
                    {p.trainings.length === 0 ? (
                      <span className="mute small">{h.noTrainings}</span>
                    ) : (
                      <ul style={{ margin: 0, paddingLeft: 18 }}>
                        {p.trainings.map((tr, i) => (
                          <li key={i}>
                            <b>{day(tr.date, lang)}</b> · {tr.courseTitle} <span className="small mute">({tr.provider})</span>
                            {tr.certificate && (
                              <div className="small mute">
                                {h.certificate}: {tr.certificate}
                              </div>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <PortalForm action="relinkParticipants" texts={formTexts(pt)} okText={h.relinked} className="inline" compact>
        <button className="btn ghost slim" type="submit">
          {h.relink}
        </button>
        <span className="small mute">{h.relinkHint}</span>
      </PortalForm>
    </>
  );
}
