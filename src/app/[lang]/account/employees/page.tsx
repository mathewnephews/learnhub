import { PortalForm } from "@/components/portal/PortalForm";
import { formTexts } from "@/components/portal/Shell";
import { getEmployees } from "@/lib/portal/company";
import { portalMetadata, portalPage } from "@/lib/portal/page";

export const generateMetadata = portalMetadata((pt) => pt.company.employees.title);

export default async function CompanyEmployees({ params }: PageProps<"/[lang]/account/employees">) {
  const { viewer, pt } = await portalPage(params, "company");
  const staff = await getEmployees(viewer.companyId!);
  const e = pt.company.employees;
  const texts = formTexts(pt);
  return (
    <>
      <h1>{e.title}</h1>
      <p className="mute" style={{ margin: 0, maxWidth: "48em" }}>{e.lead}</p>
      <div className="panel">
        <PortalForm action="saveEmployee" texts={texts}>
          <input type="hidden" name="employeeId" value="" />
          <label className="field">
            {e.fullName}
            <input name="fullName" />
          </label>
          <label className="field">
            {pt.common.email}
            <input name="email" type="email" />
          </label>
          <label className="field">
            {e.jobTitle}
            <input name="jobTitle" />
          </label>
          <div style={{ alignSelf: "end" }}>
            <button className="btn blue" type="submit">
              {e.add}
            </button>
          </div>
        </PortalForm>
      </div>
      {staff.length === 0 ? (
        <p className="mute">{e.none}</p>
      ) : (
        <ul className="plain-list">
          {staff.map((x) => (
            <li key={x.id}>
              <PortalForm action="saveEmployee" texts={texts} className="form offer-form" compact>
                <input type="hidden" name="employeeId" value={x.id} />
                <label className="field">
                  {e.fullName}
                  <input name="fullName" defaultValue={x.fullName} />
                </label>
                <label className="field">
                  {pt.common.email}
                  <input name="email" type="email" defaultValue={x.email ?? ""} />
                </label>
                <label className="field">
                  {e.jobTitle}
                  <input name="jobTitle" defaultValue={x.jobTitle ?? ""} />
                </label>
                <label className="chk">
                  <input type="checkbox" name="active" defaultChecked={x.active} />
                  {e.active}
                </label>
                <div style={{ alignSelf: "end" }}>
                  <button className="btn slim" type="submit">
                    {pt.common.save}
                  </button>
                </div>
              </PortalForm>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
