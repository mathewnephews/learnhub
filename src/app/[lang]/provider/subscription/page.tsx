import { PortalForm } from "@/components/portal/PortalForm";
import { Badge, formTexts } from "@/components/portal/Shell";
import { StatementTable } from "@/components/portal/StatementTable";
import { day, fill, money } from "@/i18n/format";
import { subscriptionPlans } from "@/lib/commercial";
import { pct } from "@/lib/money";
import { getCommissionStatement, getProviderAccount } from "@/lib/portal/provider";
import { portalMetadata, portalPage } from "@/lib/portal/page";

export const generateMetadata = portalMetadata((pt) => pt.provider.subscription.title);

/**
 * Subscription plans and commission. This is the only place providers see the plan prices:
 * they must never appear on the public site.
 */
export default async function ProviderSubscription({ params }: PageProps<"/[lang]/provider/subscription">) {
  const { lang, viewer, pt } = await portalPage(params, "provider");
  const [p, lines] = await Promise.all([getProviderAccount(viewer.providerId!), getCommissionStatement(viewer.providerId!)]);
  const sub = pt.provider.subscription;
  const texts = formTexts(pt);
  const demo = process.env.NEXT_PUBLIC_DEMO === "1";
  return (
    <>
      <h1>{sub.title}</h1>
      <p className="mute" style={{ margin: 0, maxWidth: "48em" }}>{sub.lead}</p>

      <div className="row">
        <b>{sub.current}:</b> {sub.plans[p.plan].name} <Badge status={p.planStatus} label={sub.statuses[p.planStatus]} />
        {p.planStatus === "trial" && p.trialEndsOn && <span className="small mute">{fill(sub.trialUntil, { date: day(p.trialEndsOn, lang, true) })}</span>}
        {p.planStatus === "cancelled" && <span className="small mute">{sub.cancelledNote}</span>}
      </div>

      <div className="plans">
        {subscriptionPlans.map((plan) => {
          const info = sub.plans[plan.id];
          const current = plan.id === p.plan && p.planStatus !== "cancelled";
          return (
            <div key={plan.id} className={`plan${current ? " current" : ""}`}>
              <h3 style={{ margin: 0 }}>{info.name}</h3>
              {/* The static demo is public, and plan prices must never be public. */}
              {!demo && (
                <div className="price">
                  {money(plan.priceCents, lang)} <small>{sub.perMonth}</small>
                </div>
              )}
              <ul>
                {info.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
              {current ? (
                <span className="tag ok" style={{ justifySelf: "start" }}>{sub.chosen}</span>
              ) : (
                <PortalForm action="changePlan" texts={texts} className="inline" compact>
                  <input type="hidden" name="plan" value={plan.id} />
                  <button className="btn slim" type="submit">
                    {fill(sub.choose, { plan: info.name })}
                  </button>
                </PortalForm>
              )}
            </div>
          );
        })}
      </div>
      <p className="small mute" style={{ margin: 0 }}>
        {sub.featuresNote} {demo && sub.priceHidden}
      </p>
      {p.planStatus !== "cancelled" && (
        <PortalForm action="cancelPlan" texts={texts} className="inline" compact confirm={sub.cancelHint}>
          <button className="btn link small" type="submit">
            {sub.cancel}
          </button>
          <span className="small mute">{sub.cancelHint}</span>
        </PortalForm>
      )}

      <h2>{sub.commissionTitle}</h2>
      <dl className="facts-list" style={{ margin: 0 }}>
        <div>
          <dt>{sub.open}</dt>
          <dd>{pct(p.commissionBps)}</dd>
        </div>
        <div>
          <dt>{sub.inCompany}</dt>
          <dd>{pct(p.inCompanyCommissionBps)}</dd>
        </div>
      </dl>
      <p className="small mute" style={{ margin: 0 }}>{sub.commissionNote}</p>

      <h2>{sub.statementTitle}</h2>
      <p className="small mute" style={{ margin: 0 }}>{sub.statementLead}</p>
      {lines.length ? <StatementTable lang={lang} pt={pt} lines={lines} /> : <p className="mute">{sub.none}</p>}
    </>
  );
}
