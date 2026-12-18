import { Badge } from "@/components/portal/Shell";
import { getEmails } from "@/lib/portal/admin";
import { portalMetadata, portalPage } from "@/lib/portal/page";

export const generateMetadata = portalMetadata((pt) => pt.admin.emails.title);

/** The outbox: every e-mail the platform sent, or would have sent in test mode. */
export default async function AdminEmails({ params }: PageProps<"/[lang]/admin/emails">) {
  const { pt } = await portalPage(params, "admin");
  const rows = await getEmails();
  const e = pt.admin.emails;
  return (
    <>
      <h1>{e.title}</h1>
      <p className="mute" style={{ margin: 0 }}>{e.lead}</p>
      {rows.length === 0 ? (
        <p className="mute">{pt.common.none}</p>
      ) : (
        <ul className="plain-list">
          {rows.map((m) => (
            <li key={m.id}>
              <details>
                <summary>
                  <b>{m.subject}</b> <span className="small mute">→ {m.to} · {m.createdAt.slice(0, 16)}</span>{" "}
                  <Badge status={m.status} label={e.statuses[m.status]} />
                </summary>
                <pre className="small" style={{ whiteSpace: "pre-wrap", margin: "8px 0 0", fontFamily: "inherit" }}>{m.body}</pre>
              </details>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
