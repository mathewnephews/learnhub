/** Commission and VAT arithmetic. All amounts are euro cents; rates are basis points (1000 = 10%). */

export const share = (cents: number, bps: number) => Math.round((cents * bps) / 10000);

export const pct = (bps: number) => `${(bps / 100).toLocaleString("en", { maximumFractionDigits: 2 })}%`;

/** Net, VAT and total for an amount excluding VAT. */
export function withVat(netCents: number, vatRateBps: number) {
  const vatCents = share(netCents, vatRateBps);
  return { netCents, vatCents, totalCents: netCents + vatCents };
}
