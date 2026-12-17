/* The pricing contract, in one place: every page, every card and every quota check reads these
   numbers, so a price a visitor sees is the price the checkout charges.

   Restated from `content/pricing.json` (lastCheckedAt 2026-12-17), which mirrors the frozen
   pricing contract: Free (the browser tool, no count), Standard $9.90 a month with a $6.49 first
   month for new customers, Pro $39 a month, and a one-time Cloud pack of 200 generations. */

export const ENTRY_OFFER_ID = "intro_standard_2026";

export const PLANS = [
  {
    id: "free",
    name: "Free",
    blurb: "The browser tool on your own device, no sign-in and no count.",
    images_per_month: 0, /* unlimited: the free path runs locally and is never quota-limited */
    unlimited: true,
    priority: false,
    watermark_free: true,
    monthly: { usd: 0 },
    annual: { usd: 0, per_month_usd: 0 },
    features: [
      "Unlimited generations on your own device",
      "No sign-in, nothing uploaded",
      "Watermark-free PNG",
      "Prompt history stays in the browser",
    ],
    featured: false,
    cta: "Start free",
  },
  {
    id: "standard",
    name: "Standard",
    blurb: "The cloud lane for steady use: 110 generations a month.",
    images_per_month: 110,
    priority: true,
    watermark_free: true,
    monthly: { usd: 9.9, intro_usd: 6.49 },
    annual: { usd: 99, per_month_usd: 8.25 },
    features: [
      "110 generations a month",
      "Cloud lane: server-side rendering",
      "Images kept 30 days",
      "PNG or JPEG",
      "Cancel anytime",
    ],
    featured: true,
    cta: "Try Standard",
  },
  {
    id: "pro",
    name: "Pro",
    blurb: "For people who generate every day: 480 a month, 4K and batch.",
    images_per_month: 480,
    priority: true,
    watermark_free: true,
    monthly: { usd: 39 },
    annual: { usd: 390, per_month_usd: 32.5 },
    features: [
      "480 generations a month",
      "4K export",
      "Batch output",
      "Priority cloud lane",
      "Images kept 30 days",
      "Cancel anytime",
    ],
    featured: false,
    cta: "Get Pro",
  },
  {
    id: "pack",
    name: "Cloud pack",
    blurb: "200 generations in one payment, never expiring.",
    images_per_month: 200, /* a pack, not a cycle: the quota counts it once and never resets it */
    pack: true,
    priority: true,
    watermark_free: true,
    monthly: { usd: 19 },
    annual: { usd: 19, per_month_usd: 19 },
    features: [
      "200 generations in one payment",
      "Never expires",
      "Same cloud lane as Standard",
      "Images kept 30 days",
    ],
    featured: false,
    cta: "Buy the pack",
  },
];

export function planFor(id) {
  return PLANS.find((p) => p.id === id) || PLANS[0];
}

/* The entry offer: the lowest-friction way in. Every paywall card and the home CTA lead with it. */
export const ENTRY_OFFER = {
  id: ENTRY_OFFER_ID,
  tierId: "standard",
  button: "Try Standard — $6.49 first month",
  terms: "Then $9.90/month, 110 images a month. Intro offer for new customers.",
  href: "/api/pay/checkout?plan=standard",
  priceUsd: 6.49,
  regularUsd: 9.9,
};

export function entryOffer() {
  return { id: ENTRY_OFFER_ID, offer: ENTRY_OFFER, plans: PLANS };
}
