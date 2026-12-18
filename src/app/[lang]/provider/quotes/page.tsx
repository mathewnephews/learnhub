import Link from "next/link";
import { Badge } from "@/components/portal/Shell";
import { fill, money, plural } from "@/i18n/format";
import { getProviderQuotes } from "@/lib/portal/provider";
import { portalMetadata, portalPage } from "@/lib/portal/page";

export const generateMetadata = portalMetadata((pt) => pt.provider.quotes.title);

export default async function ProviderQuotes({ params }: PageProps<"/[lang]/provider/quotes">) {
  const { lang, viewer, t, pt } = await portalPage(params, "provider");
  const rows = await getProviderQuotes(viewer.providerId!);
  const q = pt.provider.quotes;
  const demo = process.env.NEXT_PUBLIC_DEMO === "1";
  return (
    <>
      <h1>{q.title}</h1>
      <p className="mute" style={{ margin: 0 }}>{q.lead}</p>
      {rows.length === 0 ? (
        <p className="mute">{q.none}</p>
      ) : (
        <div className="tblwrap">
          <table className="tbl">
            <thead>
              <tr>
                <th>{pt.common.course}</th>
                <th>{pt.common.company}</th>
                <th>{pt.common.status}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.token}>
                  <td>
                    <b>{r.topic}</b>
                    <div className="small mute">
                      {plural(t.quotes.participants, r.participants)} · {r.postcode}
                      {r.period && ` · ${r.period}`}
                    </div>
                  </td>
                  <td>{r.companyName}</td>
                  <td>
                    <Badge status={r.requestStatus} label={q.requestStatuses[r.requestStatus]} />{" "}
                    {r.quote ? (
                      <>
                        <Badge status={r.quote.status} label={q.statuses[r.quote.status]} />
                        <div className="small">{fill(q.yours, { total: money(r.quote.totalCents, lang) })}</div>
                      </>
                    ) : (
                      <div className="small mute">{q.notAnswered}</div>
                    )}
                  </td>
                  <td>
                    {/* The static demo has one example invite page. */}
                    <Link className="btn slim" href={`/${lang}/quote-invite/${demo ? "demo" : r.token}`}>
                      {r.quote || r.requestStatus !== "sent" ? q.view : q.answer}
                    </Link>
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
