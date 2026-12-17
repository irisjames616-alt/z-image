/**
 * The pricing contract the pages read.
 *
 * One copy of the numbers, in the site's own files: content/pricing.json says them to a visitor
 * in words, backend/offers.mjs says them to the Worker, and this module says them to the pricing
 * page and every paywall card, so a price on a button is the price checkout charges. No component
 * types a price of its own.
 *
 * The numbers below are the approved contract (content/pricing.json, lastCheckedAt 2026-12-17):
 * Free $0 with no generation count in the browser, Standard $9.90 a month ($6.49 first month for
 * new customers) for 110 cloud generations, Pro $39 a month for 480, and a $19 Cloud pack of 200
 * generations that never expire.
 */

import pricingContract from "@/content/pricing.json";

export type Billing = "monthly" | "annual";

export type Tier = {
  /** free | standard | pro | pack — the id checkout charges with. */
  id: string;
  name: string;
  blurb: string;
  priceMonthlyUsd: number;
  /** null when the contract gives the tier no annual billing. */
  priceAnnualUsd: number | null;
  /** The annual price shown as its monthly equivalent, the big number on a yearly card. */
  annualPerMonthUsd: number | null;
  /** The first period's price when the contract has an intro offer. */
  introUsd: number | null;
  /** Generations a month; null when the plan has no count (free) or no period (the pack). */
  imagesPerMonth: number | null;
  /** One-time generations for the pack, which never expire. */
  packImages: number | null;
  /** Generations a month, for the rows that read "per month"; same count as imagesPerMonth. */
  monthlyImages: number | null;
  unlimited: boolean;
  pack: boolean;
  featured: boolean;
  cta: string;
  /** data-shipsite-offer for this tier's checkout link. */
  offerId: string;
  features: string[];
};

/* The contract's prices, read from the approved copy file so a page and checkout cannot drift. */
const contract: {
  lastCheckedAt?: string;
  tiers?: {
    id: string;
    name: string;
    blurb?: string;
    priceUsd?: number;
    introUsd?: number | null;
    imagesPerMonth?: number | null;
    annualUsd?: number | null;
    annualPerMonthUsd?: number | null;
    unlimited?: boolean;
    pack?: boolean;
    packImages?: number | null;
    featured?: boolean;
    cta?: string;
    offerId?: string;
    features?: string[];
  }[];
  entryOffer?: { id: string; tierId: string; button: string; price: number; regular: number; terms: string; href: string };
} = pricingContract as unknown as {
  lastCheckedAt?: string;
  tiers?: {
    id: string;
    name: string;
    blurb?: string;
    priceUsd?: number;
    introUsd?: number | null;
    imagesPerMonth?: number | null;
    annualUsd?: number | null;
    annualPerMonthUsd?: number | null;
    unlimited?: boolean;
    pack?: boolean;
    packImages?: number | null;
    featured?: boolean;
    cta?: string;
    offerId?: string;
    features?: string[];
  }[];
  entryOffer?: { id: string; tierId: string; button: string; price: number; regular: number; terms: string; href: string };
};

const TIERS: Tier[] = (contract.tiers ?? []).map((t) => {
  const pack = Boolean(t.pack) || (t.packImages ?? null) !== null;
  const unlimited = Boolean(t.unlimited);
  return {
    id: t.id,
    name: t.name,
    blurb: t.blurb ?? "",
    priceMonthlyUsd: t.priceUsd ?? 0,
    priceAnnualUsd: t.annualUsd ?? null,
    annualPerMonthUsd:
      t.annualPerMonthUsd ??
      (t.annualUsd != null ? Math.round((t.annualUsd / 12) * 100) / 100 : null),
    introUsd: t.introUsd ?? null,
    imagesPerMonth: unlimited ? null : (t.imagesPerMonth ?? null),
    packImages: t.packImages ?? null,
    monthlyImages: unlimited ? null : (t.imagesPerMonth ?? null),
    unlimited,
    pack,
    featured: Boolean(t.featured),
    cta: t.cta ?? "",
    offerId: t.offerId ?? "",
    features: t.features ?? [],
  };
});

export function getTiers(): Tier[] {
  return TIERS;
}

export function tierById(id: string): Tier | undefined {
  return TIERS.find((t) => t.id === id);
}

export type EntryOffer = {
  id: string;
  tierId: string;
  button: string;
  price: number;
  regular: number;
  terms: string;
  href: string;
};

/** The lowest-friction way in: Standard's first month, straight to that plan's checkout. */
export const ENTRY_OFFER: EntryOffer = contract.entryOffer
  ? {
      id: contract.entryOffer.id,
      tierId: contract.entryOffer.tierId,
      button: contract.entryOffer.button,
      price: contract.entryOffer.price,
      regular: contract.entryOffer.regular,
      terms: contract.entryOffer.terms,
      href: contract.entryOffer.href,
    }
  : {
      id: "intro_standard_2026",
      tierId: "standard",
      button: "Try Standard — $6.49 first month",
      price: 6.49,
      regular: 9.9,
      terms: "Then $9.90/month, 110 images a month. Intro offer for new customers.",
      href: "/api/pay/checkout?plan=standard",
    };

export function getEntryOffer(): EntryOffer {
  return ENTRY_OFFER;
}

/** The checkout link for a tier in a billing period: free opens the tool, the pack is one-time. */
export function checkoutHref(tierId: string, billing: Billing = "monthly"): string {
  const t = tierById(tierId);
  if (!t || t.id === "free") return "/";
  if (t.pack) return "/api/pay/checkout?plan=pack";
  return billing === "annual" && t.priceAnnualUsd
    ? `/api/pay/checkout?plan=${t.id}&period=yearly`
    : `/api/pay/checkout?plan=${t.id}`;
}

/** The offer id a checkout link carries for this tier in this billing period. */
export function offerIdFor(tier: Tier, billing: Billing): string {
  if (billing === "annual" && tier.priceAnnualUsd) return `${tier.id}_yearly`;
  return tier.offerId;
}

export function formatUsd(n: number): string {
  return `$${n.toFixed(2).replace(/\.00$/, "")}`;
}
