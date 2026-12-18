import { Shell } from "@/components/portal/Shell";
import { getProviderAccount, getProviderSummary } from "@/lib/portal/provider";
import { portalPage } from "@/lib/portal/page";

export default async function ProviderLayout({ children, params }: LayoutProps<"/[lang]/provider">) {
  const { lang, viewer, pt } = await portalPage(params, "provider");
  const [p, sum] = await Promise.all([getProviderAccount(viewer.providerId!), getProviderSummary(viewer.providerId!)]);
  const n = pt.provider.nav;
  const base = `/${lang}/provider`;
  return (
    <Shell
      lang={lang}
      pt={pt}
      viewer={viewer}
      portal={pt.login.portals.provider}
      org={p.name}
      links={[
        { href: base, label: n.home },
        { href: `${base}/courses`, label: n.courses },
        { href: `${base}/agenda`, label: n.agenda },
        { href: `${base}/registrations`, label: n.registrations, badge: sum.priceMissing },
        { href: `${base}/quotes`, label: n.quotes, badge: sum.openQuotes },
        { href: `${base}/documents`, label: n.documents },
        { href: `${base}/profile`, label: n.profile },
        { href: `${base}/subscription`, label: n.subscription },
      ]}
    >
      {children}
    </Shell>
  );
}
