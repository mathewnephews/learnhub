import Link from "next/link";
import { PortalForm } from "@/components/portal/PortalForm";
import { formTexts } from "@/components/portal/Shell";
import { localeNames } from "@/i18n/config";
import { fill } from "@/i18n/format";
import { getProviderAccount } from "@/lib/portal/provider";
import { portalMetadata, portalPage } from "@/lib/portal/page";

export const generateMetadata = portalMetadata((pt) => pt.provider.profile.title);

export default async function ProviderProfile({ params }: PageProps<"/[lang]/provider/profile">) {
  const { lang, viewer, pt } = await portalPage(params, "provider");
  const p = await getProviderAccount(viewer.providerId!);
  const f = pt.provider.profile;
  return (
    <>
      <div className="row between">
        <h1>{f.title}</h1>
        {p.verified && (
          <Link className="small" href={`/${lang}/providers/${p.slug}`}>
            {f.viewPage}
          </Link>
        )}
      </div>
      <p className="mute" style={{ margin: 0 }}>{f.lead}</p>
      <PortalForm action="saveProviderProfile" texts={formTexts(pt)}>
        <label className="field">
          {f.email}
          <input name="email" type="email" defaultValue={p.email} />
        </label>
        <label className="field">
          {f.website}
          <input name="website" type="url" defaultValue={p.website ?? ""} placeholder="https://" />
        </label>
        <label className="field">
          {f.city}
          <input name="city" defaultValue={p.city ?? ""} />
        </label>
        <label className="field">
          {f.vat}
          <input name="vatNumber" defaultValue={p.vatNumber ?? ""} />
        </label>
        {(["Nl", "Fr", "En"] as const).map((k) => (
          <label key={k} className="field full">
            {fill(f.about, { lang: localeNames[k.toLowerCase() as "nl" | "fr" | "en"] })}
            <textarea name={`about${k}`} rows={3} defaultValue={p[`about${k}`] ?? ""} />
          </label>
        ))}
        <label className="field full">
          {f.recognitions}
          <textarea name="recognitions" rows={3} defaultValue={p.recognitions ?? ""} />
          <span className="hint">{f.recognitionsHint}</span>
        </label>
        <div className="full">
          <button className="btn blue" type="submit">
            {pt.common.save}
          </button>
        </div>
      </PortalForm>
    </>
  );
}
