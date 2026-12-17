/* What a tier actually gets, and what a buyer has paid for.

   The numbers live in one place — offers.mjs, which is the site's own pricing contract — so a page,
   a quota check and a paywall can never disagree about what a plan allows. */

import { findRecordByColumn, createRecord, updateRecord } from "./store.mjs";
import { planFor } from "./offers.mjs";

export function entitlementsFor(tierId) {
  const tier = planFor(tierId) || planFor("free");
  const monthly = Number(tier.images_per_month || 0);
  const pack = Boolean(tier.pack);
  /* Free runs with no count in the browser; a pack is a lifetime balance, not a monthly cycle. */
  const unlimited = Boolean(tier.unlimited) || (!pack && monthly <= 0);
  return {
    tierId: tier.id,
    name: tier.name,
    monthlyImages: unlimited ? null : monthly,
    unlimited,
    pack,
    priorityLane: Boolean(tier.priority),
    watermarkFree: Boolean(tier.watermark_free),
    priceUsd: tier.monthly?.usd ?? 0,
    annualUsd: tier.annual?.usd ?? null,
  };
}

export async function recordPurchase(env, { tierId, amountUsd, provider, reference, at }) {
  const tier = planFor(tierId) || planFor("free");
  await createRecord(env, "purchases", {
    user_id: null,
    email: null,
    tier_id: tier.id,
    amount_usd: String(amountUsd),
    provider,
    provider_reference: reference,
    created_at: at,
  }).catch(() => {});
  /* A purchase also writes the entitlement where the quota reads it, so a buyer's plan takes
     effect the moment the money lands, whatever the webhook order turns out to be. */
  if (reference) {
    const existing = await findRecordByColumn(env, "users", "stripe_subscription_id", reference).catch(() => null);
    if (existing) {
      await updateRecord(env, "users", { stripe_subscription_id: reference }, {
        tier_id: tier.id,
        entitlements: JSON.stringify(entitlementsFor(tier.id)),
        plan_period_end: new Date(Date.now() + 30 * 864e5).toISOString(),
      }).catch(() => {});
    }
  }
}
