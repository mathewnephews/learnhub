import Link from "next/link";
import { AgendaTable } from "@/components/portal/AgendaTable";
import { getProviderAgenda } from "@/lib/portal/provider";
import { portalMetadata, portalPage } from "@/lib/portal/page";

export const generateMetadata = portalMetadata((pt) => pt.provider.agenda.past);

export default async function ProviderAgendaPast({ params }: PageProps<"/[lang]/provider/agenda/past">) {
  const { lang, viewer, t, pt } = await portalPage(params, "provider");
  const rows = await getProviderAgenda(lang, viewer.providerId!, { past: true });
  const a = pt.provider.agenda;
  return (
    <>
      <div className="row between">
        <h1>{a.past}</h1>
        <Link className="small" href={`/${lang}/provider/agenda`}>
          {a.showUpcoming}
        </Link>
      </div>
      <AgendaTable lang={lang} t={t} pt={pt} rows={rows} editable={false} />
    </>
  );
}
