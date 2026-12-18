import { Shell } from "@/components/portal/Shell";
import { getAdminSummary } from "@/lib/portal/admin";
import { portalPage } from "@/lib/portal/page";

export default async function AdminLayout({ children, params }: LayoutProps<"/[lang]/admin">) {
  const { lang, viewer, pt } = await portalPage(params, "admin");
  const sum = await getAdminSummary();
  const n = pt.admin.nav;
  const base = `/${lang}/admin`;
  return (
    <Shell
      lang={lang}
      pt={pt}
      viewer={viewer}
      portal={pt.admin.home.title}
      org="MCL Opleidingen"
      links={[
        { href: base, label: n.home },
        { href: `${base}/providers`, label: n.providers, badge: sum.applications },
        { href: `${base}/documents`, label: n.documents, badge: sum.documents },
        { href: `${base}/bookings`, label: n.bookings, badge: sum.toInvoice },
        { href: `${base}/commissions`, label: n.commissions },
        { href: `${base}/invoices`, label: n.invoices },
        { href: `${base}/complaints`, label: n.complaints, badge: sum.complaints },
        { href: `${base}/accounts`, label: n.accounts },
        { href: `${base}/emails`, label: n.emails },
      ]}
    >
      {children}
    </Shell>
  );
}
