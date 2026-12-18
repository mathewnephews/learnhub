import { PortalForm } from "@/components/portal/PortalForm";
import { Badge, formTexts } from "@/components/portal/Shell";
import { day, fill } from "@/i18n/format";
import { getComplaints } from "@/lib/portal/admin";
import { portalMetadata, portalPage } from "@/lib/portal/page";

export const generateMetadata = portalMetadata((pt) => pt.admin.complaints.title);

export default async function AdminComplaints({ params }: PageProps<"/[lang]/admin/complaints">) {
  const { lang, pt } = await portalPage(params, "admin");
  const rows = await getComplaints();
  const c = pt.admin.complaints;
  const texts = formTexts(pt);
  return (
    <>
      <h1>{c.title}</h1>
      <p className="mute" style={{ margin: 0 }}>{c.lead}</p>
      {rows.length === 0 && <p className="mute">{c.none}</p>}
      {rows.map(({ c: x, provider, company, reference }) => (
        <div key={x.id} className="panel">
          <div className="row between">
            <b>{x.subject}</b>
            <Badge status={x.status} label={c.statuses[x.status]} />
          </div>
          <div className="small mute">
            {day(x.createdAt.slice(0, 10), lang)} · {fill(c.from, { email: x.email })}
            {company && ` · ${company}`}
            {provider && ` · ${pt.common.provider}: ${provider}`}
            {reference && ` · ${reference}`}
          </div>
          <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{x.body}</p>
          <PortalForm action="updateComplaint" texts={texts}>
            <input type="hidden" name="complaintId" value={x.id} />
            <label className="field full">
              {c.response}
              <textarea name="response" rows={3} defaultValue={x.response ?? ""} />
            </label>
            <label className="field">
              {pt.common.status}
              <select name="status" defaultValue={x.status}>
                {(["open", "in_progress", "resolved"] as const).map((st) => (
                  <option key={st} value={st}>
                    {c.statuses[st]}
                  </option>
                ))}
              </select>
            </label>
            <div className="full">
              <button className="btn slim" type="submit">
                {pt.common.save}
              </button>
            </div>
          </PortalForm>
        </div>
      ))}
    </>
  );
}
