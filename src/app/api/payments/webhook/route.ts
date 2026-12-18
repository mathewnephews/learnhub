import { revalidatePath } from "next/cache";
import { fetchPaymentStatus, settlePayment } from "@/lib/payments";

/** Mollie calls this with a payment id whenever a payment changes. */
export async function POST(req: Request) {
  const id = String((await req.formData()).get("id") ?? "");
  if (!/^tr_\w+$/.test(id)) return new Response("Bad id", { status: 400 });
  try {
    const status = await fetchPaymentStatus(id);
    if (status !== "open") {
      await settlePayment(id, status);
      revalidatePath("/[lang]", "layout");
    }
  } catch (e) {
    console.error("payment webhook failed", e);
    return new Response("Error", { status: 500 });
  }
  return new Response("OK");
}
