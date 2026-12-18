import { PortalForm } from "@/components/portal/PortalForm";
import { InvoiceView } from "@/components/portal/InvoiceView";
import { Badge, formTexts } from "@/components/portal/Shell";
import { day, money, todayIso } from "@/i18n/format";
import { getInvoices } from "@/lib/portal/admin";
import { portalMetadata, portalPage } from "@/lib/portal/page";

export const generateMetadata = portalMetadata((pt) => pt.admin.invoices.title);

export default async function AdminInvoices({ params }: PageProps<"/[lang]/admin/invoices">) {
  const { lang, pt } = await portalPage(params, "admin");
  const rows = await getInvoices();
  const i = pt.admin.invoices;
  const texts = formTexts(pt);
  const today = todayIso();
  return (
    <>
      <h1>{i.title}</h1>
      <p className="mute" style={{ margin: 0 }}>{i.lead}</p>
      {rows.length === 0 ? (
        <p className="mute">{i.none}</p>
      ) : (
        <div className="tblwrap">
          <table className="tbl">
            <thead>
              <tr>
                <th>{pt.common.invoice}</th>
                <th>{i.customer}</th>
                <th className="num">{i.amount}</th>
                <th>{pt.common.status}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>
                    <a href={`#${r.number}`}>
                      <b>{r.number}</b>
                    </a>
                    <div className="small mute">
                      {i.issued} {day(r.issueDate, lang)} · {i.due} {day(r.dueDate, lang)}
                    </div>
                  </td>
                  <td>
                    {r.customerName}
                    <div className="small mute">{r.description}</div>
                  </td>
                  <td className="num">{money(r.netCents + r.vatCents, lang)}</td>
                  <td>
                    <Badge status={r.status} label={i.statuses[r.status]} />
                    {r.status === "open" && r.dueDate < today && <div className="small err-text">{i.overdue}</div>}
                  </td>
                  <td>
                    <PortalForm action="setInvoiceStatus" texts={texts} className="inline" compact>
                      <input type="hidden" name="invoiceId" value={r.id} />
                      {r.status !== "paid" && (
                        <button className="btn slim" type="submit" name="status" value="paid">
                          {i.markPaid}
                        </button>
                      )}
                      {r.status === "paid" && (
                        <button className="btn ghost slim" type="submit" name="status" value="open">
                          {i.markOpen}
                        </button>
                      )}
                      {r.status !== "cancelled" && (
                        <button className="btn link small" type="submit" name="status" value="cancelled">
                          {i.void}
                        </button>
                      )}
                    </PortalForm>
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
