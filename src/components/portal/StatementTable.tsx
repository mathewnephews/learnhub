import type { Locale } from "@/i18n/config";
import { intlLocale } from "@/i18n/config";
import { money } from "@/i18n/format";
import type { PortalDictionary } from "@/i18n/portal";
import type { StatementLine } from "@/lib/portal/provider";

const monthName = (ym: string, lang: Locale) => {
  const [y, m] = ym.split("-").map(Number);
  return new Intl.DateTimeFormat(intlLocale[lang], { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, 1)));
};

/** Commission per month (and per provider in the admin portal), with totals. */
export function StatementTable({
  lang,
  pt,
  lines,
  providerNames,
}: {
  lang: Locale;
  pt: PortalDictionary;
  lines: (StatementLine & { providerId: number })[];
  providerNames?: Map<number, string>;
}) {
  const c = pt.common;
  const kinds = pt.provider.subscription.kinds;
  const sum = (k: "grossCents" | "commissionCents") => lines.reduce((a, l) => a + l[k], 0);
  return (
    <div className="tblwrap">
      <table className="tbl">
        <thead>
          <tr>
            <th>{c.month}</th>
            {providerNames && <th>{c.provider}</th>}
            <th />
            <th className="num">{pt.provider.subscription.count}</th>
            <th className="num">
              {c.gross} <span className="hint">{c.exclVat}</span>
            </th>
            <th className="num">{c.commission}</th>
            <th className="num">{c.payout}</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((l) => (
            <tr key={`${l.providerId}-${l.month}-${l.kind}`}>
              <td>{monthName(l.month, lang)}</td>
              {providerNames && <td>{providerNames.get(l.providerId)}</td>}
              <td>{kinds[l.kind]}</td>
              <td className="num">{l.count}</td>
              <td className="num">{money(l.grossCents, lang)}</td>
              <td className="num">{money(l.commissionCents, lang)}</td>
              <td className="num">{money(l.grossCents - l.commissionCents, lang)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={providerNames ? 4 : 3}>{c.total}</td>
            <td className="num">{money(sum("grossCents"), lang)}</td>
            <td className="num">{money(sum("commissionCents"), lang)}</td>
            <td className="num">{money(sum("grossCents") - sum("commissionCents"), lang)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
