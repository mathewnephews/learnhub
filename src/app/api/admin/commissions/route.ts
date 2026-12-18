import { getViewer } from "@/lib/auth";
import { getProviderNames } from "@/lib/portal/admin";
import { getCommissionStatement } from "@/lib/portal/provider";

/** The commission report as CSV (semicolon-separated, for Excel in Belgium). Admins only. */
export async function GET() {
  const viewer = await getViewer();
  if (viewer?.role !== "admin") return new Response("Not found", { status: 404 });
  const [lines, names] = await Promise.all([getCommissionStatement(), getProviderNames()]);
  const eur = (c: number) => (c / 100).toFixed(2).replace(".", ",");
  const cell = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const rows = [
    ["month", "provider", "type", "items", "turnover_excl_vat", "commission", "payout"],
    ...lines.map((l) => [
      l.month,
      cell(names.get(l.providerId) ?? String(l.providerId)),
      l.kind === "open" ? "open" : "in-company",
      String(l.count),
      eur(l.grossCents),
      eur(l.commissionCents),
      eur(l.grossCents - l.commissionCents),
    ]),
  ];
  return new Response("\uFEFF" + rows.map((r) => r.join(";")).join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="upwise-commissions.csv"',
      "Cache-Control": "private, no-store",
    },
  });
}
