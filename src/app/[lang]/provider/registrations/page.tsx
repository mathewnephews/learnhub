import { PortalForm } from "@/components/portal/PortalForm";
import { Badge, formTexts } from "@/components/portal/Shell";
import { day, money, todayIso } from "@/i18n/format";
import { pct } from "@/lib/money";
import { getProviderBookings, type ProviderBooking } from "@/lib/portal/provider";
import { portalMetadata, portalPage } from "@/lib/portal/page";

export const generateMetadata = portalMetadata((pt) => pt.provider.registrations.title);

export default async function ProviderRegistrations({ params }: PageProps<"/[lang]/provider/registrations">) {
  const { lang, viewer, t, pt } = await portalPage(params, "provider");
  const rows = await getProviderBookings(lang, viewer.providerId!);
  const r = pt.provider.registrations;
  const today = todayIso();
  const texts = formTexts(pt);
  const upcoming = rows.filter((b) => b.date >= today).reverse();
  const past = rows.filter((b) => b.date < today);

  const table = (list: ProviderBooking[]) => (
    <div className="tblwrap">
      <table className="tbl">
        <thead>
          <tr>
            <th>{pt.common.date}</th>
            <th>{pt.common.company}</th>
            <th>{pt.common.participants}</th>
            <th className="num">{pt.common.price}</th>
            <th className="num">{pt.common.commission}</th>
          </tr>
        </thead>
        <tbody>
          {list.map((b) => (
            <tr key={b.id}>
              <td>
                <b style={{ whiteSpace: "nowrap" }}>{day(b.date, lang)}</b>
                <div>{b.courseTitle}</div>
                <div className="small mute">
                  {b.city ?? t.common.online} · {b.reference}
                </div>
              </td>
              <td>
                {b.companyName}
                <div className="small mute">
                  {r.contact}: {b.contactName}, <a href={`mailto:${b.email}`}>{b.email}</a>
                  {b.phone && `, ${b.phone}`}
                </div>
                <div className="row" style={{ marginTop: 4, gap: 4 }}>
                  {b.status === "cancelled" && <Badge status="cancelled" label={r.cancelled} />}
                  {b.paymentStatus === "paid" && <Badge status="paid" label={r.paid} />}
                </div>
              </td>
              <td>
                <ol style={{ margin: 0, paddingLeft: 18 }}>
                  {b.participants.map((p, i) => (
                    <li key={i}>{p}</li>
                  ))}
                </ol>
              </td>
              <td className="num">
                {b.grossCents !== null ? (
                  <>
                    {money(b.grossCents, lang)}
                    <div className="small mute">
                      {b.seats} × {money(b.unitPriceCents!, lang)}
                    </div>
                  </>
                ) : b.status === "confirmed" ? (
                  <PortalForm action="setBookingPrice" texts={texts} className="inline" compact>
                    <input type="hidden" name="bookingId" value={b.id} />
                    <input name="price" inputMode="decimal" aria-label={r.setPrice} placeholder="€" style={{ width: "6em" }} />
                    <button className="btn slim" type="submit">
                      {r.confirmPrice}
                    </button>
                  </PortalForm>
                ) : (
                  "-"
                )}
              </td>
              <td className="num">
                {b.commissionCents !== null && b.status === "confirmed" ? (
                  <>
                    {money(b.commissionCents, lang)}
                    <div className="small mute">{pct(b.commissionBps)}</div>
                  </>
                ) : (
                  "-"
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <>
      <h1>{r.title}</h1>
      <p className="mute" style={{ margin: 0, maxWidth: "48em" }}>{r.lead}</p>
      {rows.length === 0 && <p className="mute">{r.none}</p>}
      {upcoming.length > 0 && (
        <>
          <h2>{r.upcoming}</h2>
          {upcoming.some((b) => b.grossCents === null && b.status === "confirmed") && <p className="small mute" style={{ margin: 0 }}>{r.setPrice}.</p>}
          {table(upcoming)}
        </>
      )}
      {past.length > 0 && (
        <>
          <h2>{r.past}</h2>
          {table(past)}
        </>
      )}
    </>
  );
}
