/**
 * Downloads the public training calendar of MCL Opleidingen and saves it to seed/mcl.json,
 * which `npm run db:seed` loads. Run it again to refresh dates and free seats:
 *
 *   npm run import:mcl
 *   npm run import:mcl -- saved-page.html   # parse a downloaded copy instead
 *
 * The calendar has no prices, durations or descriptions; the seed fills in what it can.
 */
import { readFileSync, writeFileSync } from "node:fs";

const URL = "https://mclopleidingen.be/opleidingskalender/";

export type McSession = {
  date: string;
  city: string;
  region: string;
  /** Free seats; 0 when the session is full. */
  seatsLeft: number;
  /** Id used by MCL's registration system. */
  registrationId: string | null;
};
export type McCourse = { category: string; title: string; code: string | null; sessions: McSession[] };

const decode = (s: string) =>
  s
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&#0?38;/g, "&")
    .replace(/&#0?39;|&#8217;|&rsquo;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const grab = (re: RegExp, s: string) => {
  const m = re.exec(s);
  return m ? decode(m[1]) : null;
};

export function parseCalendar(html: string): McCourse[] {
  const articles = html.match(/<article class="kalender-course"[\s\S]*?<\/article>/g) ?? [];
  return articles.map((a) => {
    const sessions = (a.match(/<li class="kalender-session[^"]*"[\s\S]*?<\/li>/g) ?? []).map((li) => {
      const seats = grab(/class="kalender-seats[^"]*">([\s\S]*?)<\/span>/, li) ?? "";
      const n = /(\d+)/.exec(seats);
      return {
        date: /datetime="(\d{4}-\d{2}-\d{2})"/.exec(li)?.[1] ?? "",
        city: grab(/<span class="kalender-place"><strong>([\s\S]*?)<\/strong>/, li) ?? "",
        region: grab(/<span class="kalender-region">([\s\S]*?)<\/span>/, li) ?? "",
        seatsLeft: /volzet/i.test(seats) || !n ? 0 : Number(n[1]),
        registrationId: /[?&](?:amp;|#038;)?id=([A-Z0-9]+)/.exec(li)?.[1] ?? null,
      };
    });
    return {
      category: decode(/data-category="([^"]*)"/.exec(a)?.[1] ?? ""),
      title: grab(/<h3 class="kalender-course__title">([\s\S]*?)<\/h3>/, a) ?? "",
      code: grab(/<p class="kalender-course__code">([\s\S]*?)<\/p>/, a),
      sessions: sessions.filter((x) => x.date && x.city),
    };
  });
}

async function main() {
  const file = process.argv[2];
  let html: string;
  if (file) {
    html = readFileSync(file, "utf8");
  } else {
    const res = await fetch(URL, { headers: { "User-Agent": "LearnHub calendar import" } });
    if (!res.ok) throw new Error(`${URL} answered ${res.status}`);
    html = await res.text();
  }
  const courses = parseCalendar(html).filter((c) => c.title && c.sessions.length);
  if (courses.length === 0) throw new Error("No courses found: the calendar page layout may have changed.");
  const dates = courses.reduce((n, c) => n + c.sessions.length, 0);
  writeFileSync(
    "seed/mcl.json",
    JSON.stringify({ source: URL, importedAt: new Date().toISOString().slice(0, 10), courses }, null, 1) + "\n",
  );
  console.log(`Saved ${courses.length} courses and ${dates} dates to seed/mcl.json`);
}

if (process.argv[1]?.endsWith("import-mcl.ts")) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
