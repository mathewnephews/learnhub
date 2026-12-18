import { PortalForm } from "@/components/portal/PortalForm";
import { Badge, formTexts } from "@/components/portal/Shell";
import { day, money } from "@/i18n/format";
import { pct } from "@/lib/money";
import { getAcceptedQuotes, getAdminBookings } from "@/lib/portal/admin";
import { portalMetadata, portalPage } from "@/lib/portal/page";

export const generateMetadata = portalMetadata((pt) => pt.admin.bookings.title);

export default async function AdminBookings({ params }: PageProps<"/[lang]/admin/bookings">) {
  const { lang, t, pt } = await portalPage(params, "admin");
  const [rows, quotes] = await Promise.all([getAdminBookings(lang), getAcceptedQuotes()]);
  const b = pt.admin.bookings;
  const texts = formTexts(pt);
  return (
    <>
      <h1>{b.title}</h1>
      <p className="mute" style={{ margin: 0 }}>{b.lead}</p>
      {rows.length === 0 ? (
        <p className="mute">{b.none}</p>
      ) : (
        <div className="tblwrap">
          <table className="tbl">
            <thead>
              <tr>
                <th>{pt.common.reference}</th>
                <th>{pt.common.course}</th>
                <th>{pt.common.company}</th>
                <th className="num">{pt.common.gross}</th>
                <th className="num">{pt.common.commission}</th>
                <th>{pt.common.invoice}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>
                    <b>{r.reference}</b>
                    <div className="small mute">{day(r.createdAt.slice(0, 10), lang)}</div>
                    <div className="row" style={{ gap: 4, marginTop: 4 }}>
                      <Badge status={r.status} label={b.statuses[r.status]} />
                      {r.paymentStatus !== "none" && <Badge status={r.paymentStatus} label={b.payment[r.paymentStatus]} />}
                    </div>
                  </td>
                  <td>
                    {r.courseTitle}
                    <div className="small mute">
                      {r.provider} · {day(r.date, lang)} · {r.city ?? t.common.online}
                    </div>
                    <div className="small mute">{r.participants.join(", ")}</div>
                  </td>
                  <td>
                    {r.companyName}
                    <div className="small mute">
                      <a href={`mailto:${r.email}`}>{r.email}</a>
                    </div>
                  </td>
                  <td className="num">
                    {r.grossCents !== null ? money(r.grossCents, lang) : <span className="small mute">{b.waitingPrice}</span>}
                    <div className="small mute">{r.seats} × {r.unitPriceCents !== null ? money(r.unitPriceCents, lang) : "?"}</div>
                  </td>
                  <td className="num">
                    {r.commissionCents !== null ? money(r.commissionCents, lang) : "-"}
                    <div className="small mute">{pct(r.commissionBps)}</div>
                  </td>
                  <td>
                    {r.invoice ? (
                      <Badge status={r.invoiceStatus!} label={r.invoice} />
                    ) : r.status === "confirmed" && r.grossCents !== null ? (
                      <PortalForm action="createInvoice" texts={texts} className="inline" compact>
                        <input type="hidden" name="bookingId" value={r.id} />
                        <input type="hidden" name="quoteId" value="" />
                        <button className="btn slim" type="submit">
                          {b.makeInvoice}
                        </button>
                      </PortalForm>
                    ) : null}
                    {r.status === "confirmed" && (
                      <PortalForm action="cancelBooking" texts={texts} className="inline" compact confirm={b.cancelHint}>
                        <input type="hidden" name="bookingId" value={r.id} />
                        <button className="btn link small" type="submit">
                          {b.cancel}
                        </button>
                      </PortalForm>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2>{b.quotesTitle}</h2>
      {quotes.length === 0 ? (
        <p className="mute">{b.noQuotes}</p>
      ) : (
        <div className="tblwrap">
          <table className="tbl">
            <thead>
              <tr>
                <th>{pt.common.course}</th>
                <th>{pt.common.company}</th>
                <th className="num">{pt.common.gross}</th>
                <th className="num">{pt.common.commission}</th>
                <th>{pt.common.invoice}</th>
              </tr>
            </thead>
            <tbody>
              {quotes.map(({ q, provider, request, invoice }) => (
                <tr key={q.id}>
                  <td>
                    {request.topic}
                    <div className="small mute">
                      {provider} · {q.dates}
                    </div>
                  </td>
                  <td>{request.companyName}</td>
                  <td className="num">{money(q.totalCents, lang)}</td>
                  <td className="num">{q.commissionBps != null ? pct(q.commissionBps) : "-"}</td>
                  <td>
                    {invoice ?? (
                      <PortalForm action="createInvoice" texts={texts} className="inline" compact>
                        <input type="hidden" name="bookingId" value="" />
                        <input type="hidden" name="quoteId" value={q.id} />
                        <button className="btn slim" type="submit">
                          {b.makeInvoice}
                        </button>
                      </PortalForm>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
