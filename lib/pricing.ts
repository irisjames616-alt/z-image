// The site's price numbers, read from lib/site-config.json at build time.
//
// Two rules from the pricing contract (pricing.md §1): the entry price and the
// tier table are one data source, so the pricing page, the home page and the
// paywall cards can never disagree, and nothing a visitor reads can disagree
// with what the Worker charges (backend/offers.mjs reads the same JSON).
//
// `entryOffer` (the intro: $2 first month, then $5/month) and `tiers` (the
// ladder's monthly/annual prices) are kept in the config because the copy agent
// and the owner both edit them from the Studio; a page never types a price.
// `checkoutHref("starter")` is the only link to the provider: one checkout per
// tier, monthly and annual alike (both sets are in the page's HTML).

import siteConfigJson from "./site-config.json";

export type TierId = "free" | "starter" | "pro";

/** What one tier charges, from the pricing contract's tier table. */
export type Tier = {
  id: TierId;
  name: string;
  /** Images the tier buys per month. */
  monthlyImages: number;
  priceMonthlyUsd: number;
  /** The yearly price in USD (billed once a year). null on the free tier. */
  priceAnnualUsd: number | null;
};

/** The intro offer: today's price, the regular price after it, and the link. */
export type EntryOffer = {
  id: string;
  tierId: TierId;
  plan: string;
  button: string;
  terms: string | null;
  href: string;
  priceMonthlyUsd: number;
  regularMonthlyUsd: number;
  annual: { monthlyUsd: number; totalUsd: number; savingsUsd: number } | null;
  freeDailyImages: number;
};

type ConfigJson = {
  entryOffer?: EntryOffer;
  tiers?: Tier[];
};

const json = siteConfigJson as unknown as ConfigJson;

/** The entry offer, or null when the contract's config carries none. */
export function getEntryOffer(): EntryOffer | null {
  const offer = json.entryOffer;
  if (!offer || !offer.tierId || !offer.button) return null;
  return offer;
}

/** The tier table, empty when the config carries none. */
export function getTiers(): Tier[] {
  return Array.isArray(json.tiers) ? json.tiers : [];
}

/** One tier by id, or null. */
export function getTier(id: string): Tier | null {
  return getTiers().find((tier) => tier.id === id) ?? null;
}

/** The checkout the pricing page's and the home page's paid buttons press:
 *  the provider's own hosted checkout for that tier. */
export function checkoutHref(tierId: string): string {
  return `/api/pay/checkout?plan=${encodeURIComponent(tierId)}`;
}
