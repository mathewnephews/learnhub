import { DocumentMeta } from "@/components/portal/DocumentList";
import { PortalForm } from "@/components/portal/PortalForm";
import { formTexts } from "@/components/portal/Shell";
import { getAllDocuments } from "@/lib/portal/admin";
import { portalMetadata, portalPage } from "@/lib/portal/page";

export const generateMetadata = portalMetadata((pt) => pt.admin.documents.title);

export default async function AdminDocuments({ params }: PageProps<"/[lang]/admin/documents">) {
  const { lang, pt } = await portalPage(params, "admin");
  const docs = await getAllDocuments();
  const d = pt.admin.documents;
  const texts = formTexts(pt);
  return (
    <>
      <h1>{d.title}</h1>
      <p className="mute" style={{ margin: 0, maxWidth: "48em" }}>{d.lead}</p>
      {docs.length === 0 ? (
        <p className="mute">{d.none}</p>
      ) : (
        <ul className="plain-list">
          {docs.map(({ d: doc, provider }) => (
            <li key={doc.id}>
              <div>
                <b>{provider}</b>: {doc.title}
              </div>
              <DocumentMeta d={doc} lang={lang} pt={pt} />
              <PortalForm action="reviewDocument" texts={texts} className="inline" compact>
                <input type="hidden" name="documentId" value={doc.id} />
                <input name="note" placeholder={d.note} aria-label={d.note} defaultValue={doc.reviewNote ?? ""} style={{ minWidth: "16em" }} />
                <button className="btn blue slim" type="submit" name="decision" value="approved">
                  {d.approve}
                </button>
                <button className="btn ghost slim" type="submit" name="decision" value="rejected">
                  {d.reject}
                </button>
              </PortalForm>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
