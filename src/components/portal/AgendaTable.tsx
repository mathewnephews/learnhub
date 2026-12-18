import { PortalForm } from "./PortalForm";
import { formTexts } from "./Shell";
import type { Dictionary } from "@/i18n/dictionaries";
import type { PortalDictionary } from "@/i18n/portal";
import type { Locale } from "@/i18n/config";
import { day, fill } from "@/i18n/format";
import type { getProviderAgenda } from "@/lib/portal/provider";

const LIMIT = 200;

/** The provider's dates with seat counts. Upcoming dates can be changed or removed. */
export function AgendaTable({
  lang,
  t,
  pt,
  rows,
  editable,
}: {
  lang: Locale;
  t: Dictionary;
  pt: PortalDictionary;
  rows: Awaited<ReturnType<typeof getProviderAgenda>>;
  editable: boolean;
}) {
  const a = pt.provider.agenda;
  const texts = formTexts(pt);
  if (!rows.length) return <p className="mute">{a.none}</p>;
  return (
    <>
      <div className="tblwrap">
        <table className="tbl">
          <thead>
            <tr>
              <th>{pt.common.date}</th>
              <th>{pt.common.course}</th>
              <th className="num">{a.booked}</th>
              <th className="num">{a.free}</th>
              <th>{pt.common.seats}</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, LIMIT).map((r) => (
              <tr key={r.id}>
                <td style={{ whiteSpace: "nowrap" }}>{day(r.date, lang)}</td>
                <td>
                  {r.courseTitle}
                  <div className="small mute">
                    {r.city ?? t.common.online} · {t.common.languages[r.language]}
                  </div>
                </td>
                <td className="num">{r.seatsTaken}</td>
                <td className="num">{r.seatsTotal - r.seatsTaken}</td>
                <td>
                  {editable ? (
                    <div className="inline">
                      <PortalForm action="updateSession" texts={texts} className="inline" compact>
                        <input type="hidden" name="sessionId" value={r.id} />
                        <input name="seats" type="number" min={r.seatsTaken} max={500} defaultValue={r.seatsTotal} aria-label={a.seats} />
                        <button className="btn slim" type="submit">
                          {pt.common.save}
                        </button>
                      </PortalForm>
                      {r.seatsTaken === 0 && (
                        <PortalForm action="deleteSession" texts={texts} className="inline" compact>
                          <input type="hidden" name="sessionId" value={r.id} />
                          <button className="btn link small" type="submit">
                            {a.remove}
                          </button>
                        </PortalForm>
                      )}
                    </div>
                  ) : (
                    r.seatsTotal
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > LIMIT && <p className="small mute">{fill(a.limited, { n: LIMIT })}</p>}
      {editable && <p className="small mute">{a.removeHint}</p>}
    </>
  );
}
