import { PortalForm } from "@/components/portal/PortalForm";
import { formTexts } from "@/components/portal/Shell";
import { getCompany } from "@/lib/portal/company";
import { portalMetadata, portalPage } from "@/lib/portal/page";

export const generateMetadata = portalMetadata((pt) => pt.company.settings.title);

export default async function CompanySettings({ params }: PageProps<"/[lang]/account/settings">) {
  const { viewer, pt } = await portalPage(params, "company");
  const c = await getCompany(viewer.companyId!);
  const s = pt.company.settings;
  return (
    <>
      <h1>{s.title}</h1>
      <p className="mute" style={{ margin: 0 }}>{s.lead}</p>
      <PortalForm action="saveCompany" texts={formTexts(pt)}>
        <label className="field">
          {s.name}
          <input name="name" defaultValue={c.name} />
        </label>
        <label className="field">
          {s.vat}
          <input name="vatNumber" defaultValue={c.vatNumber ?? ""} />
        </label>
        <label className="field full">
          {s.address}
          <input name="address" defaultValue={c.address ?? ""} />
        </label>
        <label className="field">
          {s.invoiceEmail}
          <input name="invoiceEmail" type="email" defaultValue={c.invoiceEmail ?? ""} />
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
