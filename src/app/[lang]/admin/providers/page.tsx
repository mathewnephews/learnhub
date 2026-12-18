import Link from "next/link";
import { PortalForm } from "@/components/portal/PortalForm";
import { Badge, formTexts } from "@/components/portal/Shell";
import { day, fill, plural } from "@/i18n/format";
import { pilotOffer } from "@/lib/commercial";
import { getAdminProviders, getApplications } from "@/lib/portal/admin";
import { portalMetadata, portalPage } from "@/lib/portal/page";

export const generateMetadata = portalMetadata((pt) => pt.admin.nav.providers);

export default async function AdminProviders({ params }: PageProps<"/[lang]/admin/providers">) {
  const { lang, t, pt } = await portalPage(params, "admin");
  const [apps, providers] = await Promise.all([getApplications(), getAdminProviders()]);
  const a = pt.admin.providers;
  const sub = pt.provider.subscription;
  const texts = formTexts(pt);
  const open = apps.filter((x) => x.status === "new");
  const done = apps.filter((x) => x.status !== "new");
  return (
    <>
      <h1>{pt.admin.nav.providers}</h1>

      <h2>{a.applicationsTitle}</h2>
      <p className="small mute" style={{ margin: 0 }}>
        {fill(a.approveHint, { n: pilotOffer.partners, months: pilotOffer.freeMonths })}
      </p>
      {open.length === 0 && <p className="mute">{a.noApplications}</p>}
      {open.map((x) => (
        <div key={x.id} className="panel">
          <div className="row between">
            <b>{x.organisation}</b>
            <span className="small mute">{day(x.createdAt.slice(0, 10), lang)}</span>
          </div>
          <div className="small">
            {x.contactName} · <a href={`mailto:${x.email}`}>{x.email}</a>
            {x.website && (
              <>
                {" · "}
                <a href={x.website} target="_blank" rel="noopener noreferrer">
                  {x.website}
                </a>
              </>
            )}{" "}
            · {t.common.countries[x.country]}
          </div>
          <dl className="facts-list small" style={{ margin: 0 }}>
            {x.topics && (
              <div>
                <dt>{a.topics}</dt>
                <dd>{x.topics}</dd>
              </div>
            )}
            {x.courseCount != null && (
              <div>
                <dt>{a.courseCount}</dt>
                <dd>{x.courseCount}</dd>
              </div>
            )}
            {x.recognitions && (
              <div>
                <dt>{a.recognitions}</dt>
                <dd>{x.recognitions}</dd>
              </div>
            )}
          </dl>
          <div className="row">
            <PortalForm action="approveApplication" texts={texts} className="inline" compact>
              <input type="hidden" name="applicationId" value={x.id} />
              <input type="hidden" name="lang" value={lang} />
              <button className="btn blue slim" type="submit">
                {a.approve}
              </button>
            </PortalForm>
            <PortalForm action="rejectApplication" texts={texts} className="inline" compact>
              <input type="hidden" name="applicationId" value={x.id} />
              <button className="btn ghost slim" type="submit">
                {a.reject}
              </button>
            </PortalForm>
          </div>
        </div>
      ))}
      {done.length > 0 && (
        <details>
          <summary className="small">
            {a.statuses.approved} / {a.statuses.rejected} ({done.length})
          </summary>
          <ul className="small">
            {done.map((x) => (
              <li key={x.id}>
                {x.organisation} <Badge status={x.status} label={a.statuses[x.status]} />
              </li>
            ))}
          </ul>
        </details>
      )}

      <h2>{a.listTitle}</h2>
      {providers.map((p) => (
        <div key={p.id} className="panel">
          <div className="row between">
            <div className="row">
              <b>{p.name}</b>
              <Badge status={p.verified ? "approved" : "pending"} label={p.verified ? a.online : a.offline} />
              {p.sponsored && <span className="tag sun">{t.course.sponsored}</span>}
            </div>
            <PortalForm action="setProviderVisibility" texts={texts} className="inline" compact>
              <input type="hidden" name="providerId" value={p.id} />
              <input type="hidden" name="visible" value={p.verified ? "0" : "1"} />
              <button className={`btn slim ${p.verified ? "ghost" : "blue"}`} type="submit">
                {p.verified ? a.suspend : a.publish}
              </button>
            </PortalForm>
          </div>
          <div className="small mute">
            {plural(a.offers, p.offers)} · {fill(a.docs, { approved: p.docsApproved, pending: p.docsPending })} · {plural(a.users, p.users)} ·{" "}
            <a href={`mailto:${p.email}`}>{p.email}</a>
            {p.verified && (
              <>
                {" · "}
                <Link href={`/${lang}/providers/${p.slug}`}>{pt.provider.courses.view}</Link>
              </>
            )}
          </div>
          <PortalForm action="saveProviderTerms" texts={texts} className="form offer-form">
            <input type="hidden" name="providerId" value={p.id} />
            <label className="field">
              {a.plan}
              <select name="plan" defaultValue={p.plan}>
                {(["start", "pro", "premium"] as const).map((x) => (
                  <option key={x} value={x}>
                    {sub.plans[x].name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              {a.planStatus}
              <select name="planStatus" defaultValue={p.planStatus}>
                {(["trial", "active", "cancelled"] as const).map((x) => (
                  <option key={x} value={x}>
                    {sub.statuses[x]}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              {a.trialEnds}
              <input name="trialEndsOn" type="date" defaultValue={p.trialEndsOn ?? ""} />
            </label>
            <label className="field">
              {a.commission}
              <input name="commission" type="number" step="0.1" min={0} max={50} defaultValue={p.commissionBps / 100} />
            </label>
            <label className="field">
              {a.inCompanyCommission}
              <input name="inCompanyCommission" type="number" step="0.1" min={0} max={50} defaultValue={p.inCompanyCommissionBps / 100} />
            </label>
            <label className="chk">
              <input type="checkbox" name="sponsored" defaultChecked={p.sponsored} />
              {a.sponsored}
            </label>
            <div className="full">
              <button className="btn slim" type="submit">
                {a.saveTerms}
              </button>
            </div>
          </PortalForm>
        </div>
      ))}
    </>
  );
}
