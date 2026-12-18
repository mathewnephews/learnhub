import Link from "next/link";
import { Kpis } from "@/components/portal/Shell";
import { day, fill, todayIso } from "@/i18n/format";
import { getInvoices } from "@/lib/portal/admin";
import { getCompanyBookings, getEmployees } from "@/lib/portal/company";
import { portalMetadata, portalPage } from "@/lib/portal/page";

export const generateMetadata = portalMetadata((pt) => pt.company.nav.home);

export default async function CompanyHome({ params }: PageProps<"/[lang]/account">) {
  const { lang, viewer, t, pt } = await portalPage(params, "company");
  const [bookings, employees, invoices] = await Promise.all([
    getCompanyBookings(lang, viewer.companyId!),
    getEmployees(viewer.companyId!),
    getInvoices(viewer.companyId!),
  ]);
  const h = pt.company.home;
  const base = `/${lang}/account`;
  const today = todayIso();
  const upcoming = bookings.filter((b) => b.date >= today && b.status === "confirmed").reverse();
  return (
    <>
      <h1>{fill(h.welcome, { name: viewer.name })}</h1>
      <Kpis
        items={[
          { n: upcoming.length, label: h.upcoming, href: `${base}/bookings` },
          { n: employees.filter((e) => e.active).length, label: h.employees, href: `${base}/employees` },
          { n: invoices.filter((i) => i.status === "open").length, label: h.openInvoices, href: `${base}/invoices` },
        ]}
      />
      <div className="row">
        <Link className="btn blue" href={`/${lang}/courses`}>
          {h.book}
        </Link>
        <Link className="btn ghost" href={`/${lang}/in-company`}>
          {h.inCompany}
        </Link>
      </div>
      <p className="small mute" style={{ margin: 0 }}>{h.loggedInNote}</p>
      <h2>{h.next}</h2>
      {upcoming.length === 0 ? (
        <p className="mute">{h.nothing}</p>
      ) : (
        <ul className="plain-list">
          {upcoming.slice(0, 5).map((b) => (
            <li key={b.id}>
              <span>
                <b>{day(b.date, lang, true)}</b> · {b.courseTitle}
              </span>
              <span className="small mute">
                {b.provider} · {b.city ?? t.common.online} · {b.participants.join(", ")}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
