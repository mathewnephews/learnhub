import { PortalForm } from "@/components/portal/PortalForm";
import { Badge, formTexts } from "@/components/portal/Shell";
import { day } from "@/i18n/format";
import { getComplaints } from "@/lib/portal/admin";
import { getCompanyBookings } from "@/lib/portal/company";
import { portalMetadata, portalPage } from "@/lib/portal/page";

export const generateMetadata = portalMetadata((pt) => pt.company.support.title);

export default async function CompanySupport({ params }: PageProps<"/[lang]/account/support">) {
  const { lang, viewer, pt } = await portalPage(params, "company");
  const [bookings, reports] = await Promise.all([getCompanyBookings(lang, viewer.companyId!), getComplaints(viewer.companyId!)]);
  const s = pt.company.support;
  return (
    <>
      <h1>{s.title}</h1>
      <p className="mute" style={{ margin: 0, maxWidth: "48em" }}>{s.lead}</p>
      <div className="panel">
        <PortalForm action="fileComplaint" texts={formTexts(pt)} okText={s.sent}>
          <label className="field full">
            {s.booking}
            <select name="bookingId" defaultValue="">
              <option value="">{s.noBooking}</option>
              {bookings.map((b) => (
                <option key={b.id} value={b.id}>
                  {day(b.date, lang)} · {b.courseTitle} · {b.reference}
                </option>
              ))}
            </select>
          </label>
          <label className="field full">
            {s.subject}
            <input name="subject" />
          </label>
          <label className="field full">
            {s.body}
            <textarea name="body" rows={4} />
          </label>
          <div className="full">
            <button className="btn blue" type="submit">
              {s.send}
            </button>
          </div>
        </PortalForm>
      </div>
      <h2>{s.list}</h2>
      {reports.length === 0 ? (
        <p className="mute">{s.none}</p>
      ) : (
        <ul className="plain-list">
          {reports.map(({ c, reference }) => (
            <li key={c.id}>
              <div className="row between">
                <b>{c.subject}</b>
                <Badge status={c.status} label={s.statuses[c.status]} />
              </div>
              <span className="small mute">
                {day(c.createdAt.slice(0, 10), lang)}
                {reference && ` · ${reference}`}
              </span>
              <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{c.body}</p>
              {c.response && (
                <div className="success small" style={{ whiteSpace: "pre-wrap" }}>
                  <b>{s.answer}:</b> {c.response}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
