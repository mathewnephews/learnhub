import { StatementTable } from "@/components/portal/StatementTable";
import { getProviderNames } from "@/lib/portal/admin";
import { getCommissionStatement } from "@/lib/portal/provider";
import { portalMetadata, portalPage } from "@/lib/portal/page";

export const generateMetadata = portalMetadata((pt) => pt.admin.commissions.title);

export default async function AdminCommissions({ params }: PageProps<"/[lang]/admin/commissions">) {
  const { lang, pt } = await portalPage(params, "admin");
  const [lines, names] = await Promise.all([getCommissionStatement(), getProviderNames()]);
  const c = pt.admin.commissions;
  const demo = process.env.NEXT_PUBLIC_DEMO === "1";
  return (
    <>
      <div className="row between">
        <h1>{c.title}</h1>
        {!demo && lines.length > 0 && (
          <a className="btn slim" href="/api/admin/commissions" download>
            {c.csv}
          </a>
        )}
      </div>
      <p className="mute" style={{ margin: 0, maxWidth: "48em" }}>{c.lead}</p>
      {lines.length ? <StatementTable lang={lang} pt={pt} lines={lines} providerNames={names} /> : <p className="mute">{c.none}</p>}
    </>
  );
}
