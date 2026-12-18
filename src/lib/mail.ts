import "server-only";
import { db, schema as s } from "@/db";

export type Mail = {
  to: string;
  subject: string;
  body: string;
  /** Secret text (e.g. a login link) left out of the stored copy once mail is really sent. */
  secret?: string;
};

/** Absolute URL for links in e-mails. Set SITE_URL in production. */
export const siteUrl = (path: string) => `${(process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, "")}${path}`;

/**
 * Sends an e-mail through Resend when RESEND_API_KEY and MAIL_FROM are set. Without them
 * (test mode) the mail is only printed in the server log. Every mail is stored in the
 * `emails` table either way, so you can see what would have been sent.
 */
export async function sendMail(m: Mail) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.MAIL_FROM;
  let status: "logged" | "sent" | "failed" = "logged";
  if (key && from) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from, to: m.to, subject: m.subject, text: m.body }),
      });
      status = res.ok ? "sent" : "failed";
      if (!res.ok) console.error("sendMail failed", res.status, await res.text());
    } catch (e) {
      status = "failed";
      console.error("sendMail failed", e);
    }
  } else {
    console.info(`[mail, test mode] To: ${m.to}\nSubject: ${m.subject}\n\n${m.body}\n`);
  }
  // In test mode the stored copy is the only way to read the mail, so it keeps everything.
  const body = m.secret && status !== "logged" ? m.body.replaceAll(m.secret, "[hidden]") : m.body;
  await db.insert(s.emails).values({ to: m.to, subject: m.subject, body, status });
}

/** Sends several mails; one failure doesn't stop the others or the caller. */
export async function sendMails(list: Mail[]) {
  await Promise.all(list.map((m) => sendMail(m).catch((e) => console.error("sendMail failed", e))));
}
