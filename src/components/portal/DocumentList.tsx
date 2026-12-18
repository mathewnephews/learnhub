import type { schema } from "@/db";
import type { Locale } from "@/i18n/config";
import { day, fill, todayIso } from "@/i18n/format";
import type { PortalDictionary } from "@/i18n/portal";
import { Badge } from "./Shell";

type Doc = typeof schema.providerDocuments.$inferSelect;

/** Status, expiry and file link of one provider document; used in both portals. */
export function DocumentMeta({ d, lang, pt }: { d: Doc; lang: Locale; pt: PortalDictionary }) {
  const dt = pt.provider.documents;
  const expired = d.validUntil && d.validUntil < todayIso();
  const demo = process.env.NEXT_PUBLIC_DEMO === "1";
  return (
    <div className="row small" style={{ gap: 8 }}>
      <Badge status={d.status} label={dt.statuses[d.status]} />
      <span className="mute">{dt.kinds[d.kind]}</span>
      {d.validUntil && (
        <span className={expired ? "err-text" : "mute"}>
          {expired ? dt.expired : fill(dt.expires, { date: day(d.validUntil, lang) })}
        </span>
      )}
      {d.fileKey && !demo ? (
        <a href={`/api/documents/${d.id}`} target="_blank" rel="noopener">
          {dt.download} ({d.fileName})
        </a>
      ) : (
        <span className="mute">{pt.admin.documents.noFile}</span>
      )}
      {d.reviewNote && <span>“{d.reviewNote}”</span>}
    </div>
  );
}
