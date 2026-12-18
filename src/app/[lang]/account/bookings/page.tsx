import Link from "next/link";
import { Badge } from "@/components/portal/Shell";
import { day, money, todayIso } from "@/i18n/format";
import { getCompanyBookings, getCompanyQuoteRequests } from "@/lib/portal/company";
import { portalMetadata, portalPage } from "@/lib/portal/page";

export const generateMetadata = portalMetadata((pt) => pt.company.bookings.title);

export default async function CompanyBookings({ params }: PageProps<"/[lang]/account/bookings">) {
  const { lang, viewer, t, pt } = await portalPage(params, "company");
  const [rows, requests] = await Promise.all([getCompanyBookings(lang, viewer.companyId!), getCompanyQuoteRequests(viewer.companyId!)]);
  const b = pt.company.bookings;
  const today = todayIso();
  const demo = process.env.NEXT_PUBLIC_DEMO === "1";
  const groups = [
    { title: b.upcoming, list: rows.filter((r) => r.date >= today).reverse() },
    { title: b.past, list: rows.filter((r) => r.date < today) },
  ];
  return (
    <>
      <h1>{b.title}</h1>
      <p className="mute" style={{ margin: 0 }}>{b.lead}</p>
      {rows.length === 0 && <p className="mute">{b.none}</p>}
      {groups
        .filter((g) => g.list.length)
        .map((g) => (
          <section key={g.title} style={{ display: "grid", gap: 10 }}>
            <h2>{g.title}</h2>
            <div className="tblwrap">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>{pt.common.date}</th>
                    <th>{pt.common.course}</th>
                    <th>{pt.common.participants}</th>
                    <th className="num">{pt.common.price}</th>
                  </tr>
                </thead>
                <tbody>
                  {g.list.map((r) => (
                    <tr key={r.id}>
                      <td style={{ whiteSpace: "nowrap" }}>
                        {day(r.date, lang)}
                        <div className="small mute">{r.reference}</div>
                      </td>
                      <td>
                        <Link href={`/${lang}/courses/${r.courseSlug}`}>{r.courseTitle}</Link>
                        <div className="small mute">
                          {r.provider} · {r.city ?? t.common.online}
                        </div>
                        {r.status === "cancelled" && <Badge status="cancelled" label={b.statuses.cancelled} />}
                      </td>
                      <td>{r.participants.join(", ")}</td>
                      <td className="num">
                        {r.unitPriceCents !== null ? (
                          <>
                            {money(r.unitPriceCents * r.seats, lang)}
                            <div className="small mute">{pt.common.exclVat}</div>
                          </>
                        ) : (
                          <span className="small mute">{b.priceLater}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ))}

      <h2>{b.quotesTitle}</h2>
      {requests.length === 0 ? (
        <p className="mute">{b.noQuotes}</p>
      ) : (
        <ul className="plain-list">
          {requests.map((q) => (
            <li key={q.id} className="row between">
              <span>
                <b>{q.topic}</b> <span className="small mute">· {q.participants} · {q.postcode}</span>
              </span>
              <span className="row">
                <Badge status={q.status} label={b.quoteStatuses[q.status]} />
                {q.token && (
                  <Link className="btn slim" href={`/${lang}/quotes/${demo ? "demo" : q.token}`}>
                    {b.viewQuotes}
                  </Link>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
