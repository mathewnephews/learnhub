import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { simulatePayment } from "@/app/actions";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { money } from "@/i18n/format";
import { getBooking } from "@/lib/catalog";
import { isTestPayment } from "@/lib/payments";

/** The static demo needs one page here; it shows "not found", since demo bookings aren't saved. */
export function generateStaticParams() {
  return process.env.STATIC_DEMO === "1" ? [{ ref: "demo" }] : [];
}

export async function generateMetadata({ params }: PageProps<"/[lang]/bookings/[ref]/pay">): Promise<Metadata> {
  const { lang } = await params;
  return hasLocale(lang) ? { title: getDictionary(lang).payment.title, robots: { index: false } } : {};
}

/** Simulated checkout, used in test mode instead of Mollie. */
export default async function TestCheckout({ params }: PageProps<"/[lang]/bookings/[ref]/pay">) {
  const { lang, ref } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  const b = await getBooking(lang, ref);
  if (!b || !isTestPayment(b.paymentId) || b.paymentStatus !== "open" || b.unitPriceCents === null) notFound();
  const net = b.unitPriceCents * b.seats;
  const total = net + Math.round((net * b.vatRateBps) / 10000);

  return (
    <section className="band">
      <div className="wrap centered">
        <h1>{t.payment.title}</h1>
        <p className="alert">{t.payment.test}</p>
        <p>
          {b.session.courseTitle} · {b.reference}
        </p>
        <p className="price">
          {money(total, lang)} <small>{t.payment.amount}</small>
        </p>
        <div className="row" style={{ justifyContent: "center" }}>
          {(["paid", "failed"] as const).map((outcome) => (
            <form key={outcome} action={simulatePayment}>
              <input type="hidden" name="lang" value={lang} />
              <input type="hidden" name="reference" value={b.reference} />
              <input type="hidden" name="outcome" value={outcome} />
              <button className={outcome === "paid" ? "btn blue" : "btn ghost"} type="submit">
                {t.payment[outcome]}
              </button>
            </form>
          ))}
        </div>
      </div>
    </section>
  );
}
