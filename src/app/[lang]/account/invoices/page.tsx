import { InvoiceView } from "@/components/portal/InvoiceView";
import { Badge } from "@/components/portal/Shell";
import { day, money } from "@/i18n/format";
import { getInvoices } from "@/lib/portal/admin";
import { portalMetadata, portalPage } from "@/lib/portal/page";

export const generateMetadata = portalMetadata((pt) => pt.company.invoices.title);

export default async function CompanyInvoices({ params }: PageProps<"/[lang]/account/invoices">) {
  const { lang, viewer, pt } = await portalPage(params, "company");
  const rows = await getInvoices(viewer.companyId!);
  const i = pt.company.invoices;
  return (
    <>
      <h1>{i.title}</h1>
      <p className="mute" style={{ margin: 0, maxWidth: "48em" }}>{i.lead}</p>
      {rows.length === 0 ? (
        <p className="mute">{i.none}</p>
      ) : (
        <div className="tblwrap">
          <table className="tbl">
            <thead>
              <tr>
                <th>{i.number}</th>
                <th>{i.description}</th>
                <th>{i.due}</th>
                <th className="num">{i.amount}</th>
                <th>{pt.common.status}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>
                    <a href={`#${r.number}`}>{r.number}</a>
                    <div className="small mute">{day(r.issueDate, lang)}</div>
                  </td>
                  <td>{r.description}</td>
                  <td style={{ whiteSpace: "nowrap" }}>{day(r.dueDate, lang)}</td>
                  <td className="num">{money(r.netCents + r.vatCents, lang)}</td>
                  <td>
                    <Badge status={r.status} label={i.statuses[r.status]} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="invoices">
        {rows.map((r) => (
          <InvoiceView key={r.id} inv={r} lang={lang} pt={pt} />
        ))}
      </div>
    </>
  );
}
