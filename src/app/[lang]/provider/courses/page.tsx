import Link from "next/link";
import { PortalForm } from "@/components/portal/PortalForm";
import { formTexts } from "@/components/portal/Shell";
import type { CourseFormat, Region, TeachLanguage } from "@/db/schema";
import type { Dictionary } from "@/i18n/dictionaries";
import type { PortalDictionary } from "@/i18n/portal";
import { plural } from "@/i18n/format";
import { getCategories } from "@/lib/catalog";
import { getAllCourses, getProviderOffers } from "@/lib/portal/provider";
import { portalMetadata, portalPage } from "@/lib/portal/page";

export const generateMetadata = portalMetadata((pt) => pt.provider.courses.title);

const formats: CourseFormat[] = ["classroom", "online", "blended"];
const languages: TeachLanguage[] = ["nl", "fr", "en"];
const regions: Region[] = ["flanders", "brussels", "wallonia"];

/** Place, region, format, language and price: the same fields for editing and adding. */
function OfferFields({
  t,
  pt,
  o,
}: {
  t: Dictionary;
  pt: PortalDictionary;
  o?: { city: string | null; region: Region | null; format: CourseFormat; language: TeachLanguage; priceCents: number | null };
}) {
  const c = pt.provider.courses;
  return (
    <>
      <label className="field">
        {c.format}
        <select name="format" defaultValue={o?.format ?? "classroom"}>
          {formats.map((f) => (
            <option key={f} value={f}>
              {t.common.formats[f]}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        {c.language}
        <select name="language" defaultValue={o?.language ?? "nl"}>
          {languages.map((l) => (
            <option key={l} value={l}>
              {t.common.languages[l]}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        {c.city}
        <input name="city" defaultValue={o?.city ?? ""} />
      </label>
      <label className="field">
        {c.region}
        <select name="region" defaultValue={o?.region ?? ""}>
          <option value="">{c.noRegion}</option>
          {regions.map((r) => (
            <option key={r} value={r}>
              {t.common.regions[r]}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        {c.price}
        <input name="price" inputMode="decimal" defaultValue={o?.priceCents == null ? "" : String(o.priceCents / 100)} placeholder={t.common.priceOnRequest} />
        <span className="hint">{c.priceHint}</span>
      </label>
    </>
  );
}

export default async function ProviderCourses({ params }: PageProps<"/[lang]/provider/courses">) {
  const { lang, viewer, t, pt } = await portalPage(params, "provider");
  const [offers, courses, categories] = await Promise.all([
    getProviderOffers(lang, viewer.providerId!),
    getAllCourses(lang),
    getCategories(lang),
  ]);
  const c = pt.provider.courses;
  const texts = formTexts(pt);

  // One block per course, with a form per place.
  const byCourse = new Map<number, typeof offers>();
  for (const o of offers) byCourse.set(o.courseId, [...(byCourse.get(o.courseId) ?? []), o]);

  return (
    <>
      <h1>{c.title}</h1>
      <p className="mute" style={{ maxWidth: "48em", margin: 0 }}>{c.lead}</p>

      <details className="panel">
        <summary>{c.addTitle}</summary>
        <p className="small mute" style={{ margin: 0 }}>{c.addLead}</p>
        <PortalForm action="createOffer" texts={texts}>
          <input type="hidden" name="lang" value={lang} />
          <label className="field full">
            {c.existing}
            <select name="courseId" defaultValue="">
              <option value="">{c.pickCourse}</option>
              {courses.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.title}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            {c.newTitle}
            <input name="newTitle" />
          </label>
          <label className="field">
            {c.category}
            <select name="categoryId" defaultValue="">
              <option value="">{c.pickCourse}</option>
              {categories.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
          <OfferFields t={t} pt={pt} />
          <div className="full">
            <button className="btn blue" type="submit">
              {c.add}
            </button>
          </div>
        </PortalForm>
      </details>

      {offers.length === 0 && <p className="mute">{pt.common.none}</p>}
      {[...byCourse.values()].map((list) => (
        <details key={list[0].courseId} className="panel">
          <summary>
            {list[0].courseTitle}{" "}
            <span className="small mute" style={{ fontWeight: 400 }}>
              · {list.map((o) => o.city ?? t.common.online).join(", ")}
              {list.some((o) => !o.active) && ` · ${c.hidden}`}
            </span>
          </summary>
          <Link className="small" href={`/${lang}/courses/${list[0].courseSlug}`}>
            {c.view}
          </Link>
          {list.map((o) => (
            <PortalForm key={o.id} action="saveOffer" texts={texts} className="form offer-form">
              <input type="hidden" name="offerId" value={o.id} />
              <OfferFields t={t} pt={pt} o={o} />
              <label className="chk">
                <input type="checkbox" name="active" defaultChecked={o.active} />
                {c.active}
              </label>
              <div className="full row between">
                <span className="small mute">{plural(c.upcoming, o.upcoming)}</span>
                <button className="btn slim" type="submit">
                  {pt.common.save}
                </button>
              </div>
            </PortalForm>
          ))}
        </details>
      ))}
    </>
  );
}
