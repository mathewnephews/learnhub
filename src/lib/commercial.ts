/*
 * Commercial terms for training providers, from the business plan (2027). These are for
 * the provider portal and invoicing. Subscription prices must never be shown on the
 * public, search-facing site.
 */

/** Commission the platform keeps per booking type, in basis points (1000 = 10%). */
export const commissionBps = { open: 1000, inCompany: 750 } as const;

/** Monthly provider subscriptions, in euro cents excluding VAT. */
export const subscriptionPlans = [
  { id: "start", priceCents: 4900 },
  { id: "pro", priceCents: 9900 },
  { id: "premium", priceCents: 19900 },
] as const;

/** Introductory offer for the first pilot partners. */
export const pilotOffer = { partners: 10, freeMonths: 3 } as const;
