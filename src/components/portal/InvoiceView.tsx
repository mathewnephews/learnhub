import { OPERATOR } from "@/content/legal";
import type { schema } from "@/db";
import type { Locale } from "@/i18n/config";
import { day, fill, money } from "@/i18n/format";
import type { PortalDictionary } from "@/i18n/portal";
import { pct } from "@/lib/money";
import { PrintButton } from "./PrintButton";
import { Badge } from "./Shell";

type Invoice = typeof schema.invoices.$inferSelect;

/**
 * One invoice from MCL Opleidingen. Invoice lists link to it by its number (#UP-2026-0001);
 * when one is opened that way, printing shows only that invoice (see .invoices in globals.css).
 */
export function InvoiceView({ inv, lang, pt }: { inv: Invoice; lang: Locale; pt: PortalDictionary }) {
  const i = pt.company.invoices;
  const demo = process.env.NEXT_PUBLIC_DEMO === "1";
  return (
    <article className="panel invoice" id={inv.number}>
      {demo && <p className="alert" style={{ margin: 0 }}>{i.example}</p>}
      <div className="row between">
        <h1 style={{ fontSize: 30 }}>{fill(i.heading, { number: inv.number })}</h1>
        <Badge status={inv.status} label={i.statuses[inv.status]} />
      </div>
      <dl className="facts-list" style={{ margin: 0 }}>
        <div>
          <dt>{i.from}</dt>
          <dd>
            {OPERATOR[lang]}
            <br />
            Upwise.be
          </dd>
        </div>
        <div>
          <dt>{i.to}</dt>
          <dd>
            {inv.customerName}
            {inv.customerVat && (
              <>
                <br />
                {inv.customerVat}
              </>
            )}
            <br />
            {inv.customerEmail}
          </dd>
        </div>
        <div>
          <dt>{i.issued}</dt>
          <dd>{day(inv.issueDate, lang, true)}</dd>
        </div>
        <div>
          <dt>{i.due}</dt>
          <dd>{day(inv.dueDate, lang, true)}</dd>
        </div>
      </dl>
      <div className="tblwrap">
        <table className="tbl">
          <thead>
            <tr>
              <th>{i.description}</th>
              <th className="num">{i.net}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{inv.description}</td>
              <td className="num">{money(inv.netCents, lang)}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <td>{fill(i.vat, { pct: pct(inv.vatRateBps) })}</td>
              <td className="num">{money(inv.vatCents, lang)}</td>
            </tr>
            <tr>
              <td>{i.totalDue}</td>
              <td className="num">{money(inv.netCents + inv.vatCents, lang)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="small mute" style={{ margin: 0 }}>{i.terms}</p>
      <div className="noprint">
        <PrintButton label={i.print} />
      </div>
    </article>
  );
}
