import { PortalForm } from "@/components/portal/PortalForm";
import { formTexts } from "@/components/portal/Shell";
import { day } from "@/i18n/format";
import { getAdminProviders, getCompanies, getUsers } from "@/lib/portal/admin";
import { portalMetadata, portalPage } from "@/lib/portal/page";

export const generateMetadata = portalMetadata((pt) => pt.admin.accounts.title);

export default async function AdminAccounts({ params }: PageProps<"/[lang]/admin/accounts">) {
  const { lang, pt } = await portalPage(params, "admin");
  const [users, companies, providers] = await Promise.all([getUsers(), getCompanies(), getAdminProviders()]);
  const a = pt.admin.accounts;
  const texts = formTexts(pt);
  return (
    <>
      <h1>{a.title}</h1>
      <p className="mute" style={{ margin: 0 }}>{a.lead}</p>
      <div className="tblwrap">
        <table className="tbl">
          <thead>
            <tr>
              <th>{pt.common.name}</th>
              <th>{a.role}</th>
              <th>{a.lastLogin}</th>
            </tr>
          </thead>
          <tbody>
            {users.map(({ u, provider, company }) => (
              <tr key={u.id}>
                <td>
                  {u.name}
                  <div className="small mute">{u.email}</div>
                </td>
                <td>
                  {a.roles[u.role]}
                  {(provider || company) && <div className="small mute">{provider ?? company}</div>}
                </td>
                <td>{u.lastLoginAt ? day(u.lastLoginAt.slice(0, 10), lang) : <span className="mute">{a.never}</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <details className="panel">
        <summary>{a.inviteTitle}</summary>
        <PortalForm action="inviteUser" texts={{ ...texts, errors: { ...texts.errors, invalid: `${texts.errors.invalid} ${a.emailTaken}` } }} okText={pt.common.saved}>
          <input type="hidden" name="lang" value={lang} />
          <label className="field">
            {pt.common.name}
            <input name="name" />
          </label>
          <label className="field">
            {pt.common.email}
            <input name="email" type="email" />
          </label>
          <label className="field">
            {a.role}
            <select name="role" defaultValue="provider">
              {(["provider", "company", "admin"] as const).map((r) => (
                <option key={r} value={r}>
                  {a.roles[r]}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            {a.providerSel}
            <select name="providerId" defaultValue="">
              <option value="">{a.choose}</option>
              {providers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            {a.companySel}
            <select name="companyId" defaultValue="">
              <option value="">{a.choose}</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <div className="full">
            <button className="btn blue" type="submit">
              {a.invite}
            </button>
          </div>
        </PortalForm>
      </details>

      <h2>{a.companiesTitle}</h2>
      <ul className="plain-list">
        {companies.map((c) => (
          <li key={c.id}>
            <b>{c.name}</b>
            <span className="small mute">
              {[c.vatNumber, c.invoiceEmail, c.address].filter(Boolean).join(" · ")}
            </span>
          </li>
        ))}
      </ul>
      <details className="panel">
        <summary>{a.newCompany}</summary>
        <PortalForm action="createCompany" texts={texts}>
          <input type="hidden" name="lang" value={lang} />
          <label className="field">
            {pt.company.settings.name}
            <input name="name" />
          </label>
          <label className="field">
            {a.vat}
            <input name="vatNumber" />
          </label>
          <label className="field">
            {a.contactName}
            <input name="contactName" />
          </label>
          <label className="field">
            {a.invoiceEmail}
            <input name="invoiceEmail" type="email" />
          </label>
          <div className="full">
            <button className="btn blue" type="submit">
              {a.create}
            </button>
          </div>
        </PortalForm>
      </details>
    </>
  );
}
