/* The pricing contract, in one place: every page, every card and every quota check reads these
   numbers, so a price a visitor sees is the price the checkout charges. */

export const ENTRY_OFFER_ID = "starter";

export type Plan = {
  id: string;
  name: string;
  blurb: string;
  images_per_month: number;
  priority: boolean;
  watermark_free: boolean;
  monthly: { usd: number };
  annual: { usd: number; per_month_usd: number };
  features: string[];
  featured: boolean;
  cta: string;
};

export const PLANS: Plan[] = [
  {
    id: "free",
    name: "Free",
    blurb: "Everything you need to make your first image.",
    images_per_month: 0,
    priority: false,
    watermark_free: true,
    monthly: { usd: 0 },
    annual: { usd: 0, per_month_usd: 0 },
    features: ["No count on your own device", "Watermark-free PNG", "Full size on the short side", "Nothing uploaded"],
    featured: false,
    cta: "Start free",
  },
  {
    id: "starter",
    name: "Starter",
    blurb: "More images, bigger sizes, and your images held for a week.",
    images_per_month: 53,
    priority: true,
    watermark_free: true,
    monthly: { usd: 5 },
    annual: { usd: 50, per_month_usd: 4.17 },
    features: [
      "53 images a month",
      "Up to 2048px on the short side",
      "Priority lane: results in seconds",
      "Images kept 7 days",
      "PNG or JPEG",
      "Cancel anytime",
    ],
    featured: true,
    cta: "Get Starter",
  },
  {
    id: "pro",
    name: "Pro",
    blurb: "For people who generate every day.",
    images_per_month: 140,
    priority: true,
    watermark_free: true,
    monthly: { usd: 12 },
    annual: { usd: 120, per_month_usd: 10 },
    features: [
      "140 images a month",
      "Up to 4096px on the short side",
      "Priority lane",
      "Images kept 30 days",
      "PNG or JPEG",
      "Cancel anytime",
    ],
    featured: false,
    cta: "Get Pro",
  },
  {
    id: "studio",
    name: "Pro",
    blurb: "A studio's volume, kept for a quarter.",
    images_per_month: 140,
    priority: true,
    watermark_free: true,
    monthly: { usd: 12 },
    annual: { usd: 120, per_month_usd: 10 },
    features: [
      "140 images a month",
      "Up to 4096px on the short side",
      "Priority lane",
      "Images kept 90 days",
      "PNG or JPEG",
      "Cancel anytime",
    ],
    featured: false,
    cta: "Get Studio",
  },
];

export function planFor(id: string): Plan {
  return PLANS.find((p) => p.id === id) || PLANS[0];
}

/* The entry offer: the lowest-friction way in. Every paywall card and the home CTA lead with it. */
export const ENTRY_OFFER = {
  id: "starter",
  tierId: "starter",
  button: "Get Starter — $2 first month",
  terms: "Then $5/month. Cancel anytime.",
  href: "/api/pay/checkout?plan=starter",
  priceUsd: 2,
  regularUsd: 5,
};

export function entryOffer() {
  return { id: ENTRY_OFFER_ID, offer: ENTRY_OFFER, plans: PLANS };
}
