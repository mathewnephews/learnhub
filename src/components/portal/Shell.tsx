import type { ReactNode } from "react";
import type { Viewer } from "@/lib/auth";
import type { Locale } from "@/i18n/config";
import type { PortalDictionary } from "@/i18n/portal";
import { fill } from "@/i18n/format";
import { PortalForm, type FormTexts } from "./PortalForm";
import { PortalNav } from "./PortalNav";

export const formTexts = (pt: PortalDictionary): FormTexts => ({
  saved: pt.common.saved,
  demoNote: pt.common.demoNote,
  errors: pt.common.errors,
});

/** Frame of every portal: title bar with the account, side navigation and the page. */
export function Shell({
  lang,
  pt,
  viewer,
  portal,
  org,
  links,
  children,
}: {
  lang: Locale;
  pt: PortalDictionary;
  viewer: Viewer;
  portal: string;
  org: string;
  links: { href: string; label: string; badge?: number }[];
  children: ReactNode;
}) {
  const demo = process.env.NEXT_PUBLIC_DEMO === "1";
  return (
    <section className="band">
      <div className="wrap">
        <div className="row between portal-head noprint">
          <p className="eyebrow" style={{ margin: 0 }}>
            {fill(pt.common.portalOf, { portal, name: org })}
          </p>
          <div className="row small">
            <span className="mute">
              {viewer.name} · {viewer.email}
            </span>
            {!demo && (
              <PortalForm action="logout" texts={formTexts(pt)} className="inline" compact>
                <input type="hidden" name="lang" value={lang} />
                <button className="btn ghost slim" type="submit">
                  {pt.common.logout}
                </button>
              </PortalForm>
            )}
          </div>
        </div>
        {demo && <p className="alert noprint">{pt.common.demoNote}</p>}
        <div className="portal">
          <PortalNav links={links} label={portal} />
          <div className="portal-main">{children}</div>
        </div>
      </div>
    </section>
  );
}

export function Kpis({ items }: { items: { n: number | string; label: string; href?: string }[] }) {
  return (
    <div className="kpis">
      {items.map((k) =>
        k.href ? (
          <a key={k.label} className="kpi" href={k.href}>
            <b>{k.n}</b>
            <span>{k.label}</span>
          </a>
        ) : (
          <div key={k.label} className="kpi">
            <b>{k.n}</b>
            <span>{k.label}</span>
          </div>
        ),
      )}
    </div>
  );
}

const tone: Record<string, string> = {
  approved: "ok", paid: "ok", accepted: "ok", resolved: "ok", confirmed: "ok", active: "ok", sent: "ok",
  pending: "warn", open: "warn", trial: "warn", new: "warn", in_progress: "warn", logged: "",
  rejected: "bad", cancelled: "bad", failed: "bad", declined: "bad", closed: "",
};

export function Badge({ status, label }: { status: string; label: string }) {
  return <span className={`tag ${tone[status] ?? ""}`}>{label}</span>;
}
