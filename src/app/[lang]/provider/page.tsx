import Link from "next/link";
import { Kpis } from "@/components/portal/Shell";
import { fill } from "@/i18n/format";
import { getProviderAccount, getProviderSummary } from "@/lib/portal/provider";
import { portalMetadata, portalPage } from "@/lib/portal/page";

export const generateMetadata = portalMetadata((pt) => pt.provider.nav.home);

export default async function ProviderHome({ params }: PageProps<"/[lang]/provider">) {
  const { lang, viewer, pt } = await portalPage(params, "provider");
  const [p, sum] = await Promise.all([getProviderAccount(viewer.providerId!), getProviderSummary(viewer.providerId!)]);
  const h = pt.provider.home;
  const base = `/${lang}/provider`;
  const todo = [
    sum.priceMissing > 0 && { n: sum.priceMissing, label: h.priceMissing, href: `${base}/registrations` },
    sum.openQuotes > 0 && { n: sum.openQuotes, label: h.openQuotes, href: `${base}/quotes` },
  ].filter((x) => !!x);
  return (
    <>
      <h1>{fill(h.welcome, { name: viewer.name })}</h1>
      {!p.verified && <p className="alert">{h.notVisible}</p>}
      <Kpis
        items={[
          { n: sum.offers, label: h.offers, href: `${base}/courses` },
          { n: sum.sessions, label: h.sessions, href: `${base}/agenda` },
          { n: sum.seatsFree, label: h.seatsFree, href: `${base}/agenda` },
          { n: sum.bookings, label: h.bookings, href: `${base}/registrations` },
        ]}
      />
      <h2>{h.todo}</h2>
      {todo.length ? (
        <ul>
          {todo.map((x) => (
            <li key={x.href}>
              <Link href={x.href}>
                {x.n} {x.label}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mute">{h.nothingTodo}</p>
      )}
    </>
  );
}
