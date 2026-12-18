import { Kpis } from "@/components/portal/Shell";
import { StatementTable } from "@/components/portal/StatementTable";
import { getAdminSummary, getProviderNames } from "@/lib/portal/admin";
import { getCommissionStatement } from "@/lib/portal/provider";
import { portalMetadata, portalPage } from "@/lib/portal/page";

export const generateMetadata = portalMetadata((pt) => pt.admin.home.title);

export default async function AdminHome({ params }: PageProps<"/[lang]/admin">) {
  const { lang, pt } = await portalPage(params, "admin");
  const [sum, lines, names] = await Promise.all([getAdminSummary(), getCommissionStatement(), getProviderNames()]);
  const h = pt.admin.home;
  const base = `/${lang}/admin`;
  const recent = lines.slice(0, 8);
  return (
    <>
      <h1>{h.title}</h1>
      <Kpis
        items={[
          { n: sum.applications, label: h.applications, href: `${base}/providers` },
          { n: sum.documents, label: h.documents, href: `${base}/documents` },
          { n: sum.complaints, label: h.complaints, href: `${base}/complaints` },
          { n: sum.toInvoice, label: h.toInvoice, href: `${base}/bookings` },
          { n: sum.openInvoices, label: h.openInvoices, href: `${base}/invoices` },
          { n: sum.bookingsMonth, label: h.bookingsMonth, href: `${base}/bookings` },
          { n: sum.providers, label: h.providers, href: `${base}/providers` },
          { n: sum.companies, label: h.companies, href: `${base}/accounts` },
        ]}
      />
      {recent.length > 0 && (
        <>
          <h2>{pt.admin.nav.commissions}</h2>
          <StatementTable lang={lang} pt={pt} lines={recent} providerNames={names} />
        </>
      )}
    </>
  );
}
