import { Shell } from "@/components/portal/Shell";
import { getCompany } from "@/lib/portal/company";
import { portalPage } from "@/lib/portal/page";

export default async function CompanyLayout({ children, params }: LayoutProps<"/[lang]/account">) {
  const { lang, viewer, pt } = await portalPage(params, "company");
  const company = await getCompany(viewer.companyId!);
  const n = pt.company.nav;
  const base = `/${lang}/account`;
  return (
    <Shell
      lang={lang}
      pt={pt}
      viewer={viewer}
      portal={pt.login.portals.company}
      org={company.name}
      links={[
        { href: base, label: n.home },
        { href: `${base}/employees`, label: n.employees },
        { href: `${base}/bookings`, label: n.bookings },
        { href: `${base}/history`, label: n.history },
        { href: `${base}/invoices`, label: n.invoices },
        { href: `${base}/support`, label: n.support },
        { href: `${base}/settings`, label: n.settings },
      ]}
    >
      {children}
    </Shell>
  );
}
