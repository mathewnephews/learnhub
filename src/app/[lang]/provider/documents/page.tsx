import { DocumentMeta } from "@/components/portal/DocumentList";
import { PortalForm } from "@/components/portal/PortalForm";
import { formTexts } from "@/components/portal/Shell";
import type { DocumentKind } from "@/db/schema";
import { getProviderDocuments } from "@/lib/portal/provider";
import { portalMetadata, portalPage } from "@/lib/portal/page";

export const generateMetadata = portalMetadata((pt) => pt.provider.documents.title);

const kinds: DocumentKind[] = ["recognition", "insurance", "company", "trainer", "other"];

export default async function ProviderDocuments({ params }: PageProps<"/[lang]/provider/documents">) {
  const { lang, viewer, pt } = await portalPage(params, "provider");
  const docs = await getProviderDocuments(viewer.providerId!);
  const d = pt.provider.documents;
  return (
    <>
      <h1>{d.title}</h1>
      <p className="mute" style={{ margin: 0, maxWidth: "48em" }}>{d.lead}</p>
      <div className="panel">
        <PortalForm action="uploadDocument" texts={formTexts(pt)}>
          <label className="field">
            {d.kind}
            <select name="kind" defaultValue="recognition">
              {kinds.map((k) => (
                <option key={k} value={k}>
                  {d.kinds[k]}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            {d.docTitle}
            <input name="title" />
          </label>
          <label className="field">
            {d.validUntil}
            <input name="validUntil" type="date" />
          </label>
          <label className="field">
            {d.file}
            <input name="file" type="file" accept="application/pdf,image/jpeg,image/png" />
            <span className="hint">{d.fileHint}</span>
          </label>
          <div className="full">
            <button className="btn blue" type="submit">
              {d.upload}
            </button>
          </div>
        </PortalForm>
      </div>
      {docs.length === 0 ? (
        <p className="mute">{d.none}</p>
      ) : (
        <ul className="plain-list">
          {docs.map((doc) => (
            <li key={doc.id}>
              <b>{doc.title}</b>
              <DocumentMeta d={doc} lang={lang} pt={pt} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
