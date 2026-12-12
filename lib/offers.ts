/**
 * Entry-offer lookup for client components.
 *
 * The pricing page's entry-offer offer lives in the approved pricing
 * contract, which `lib/pricing.ts` reads from the site's own config
 * (`tiers`, `entryOffer`). This module re-exports it under a single
 * client-safe name so that every page and tool reads the same offer
 * from the same source: no component may type a price of its own.
 *
 * If a component here needs an offer, `getEntryOffer()` returns it:
 *
 *   { id, tierId, label, price, terms, href, comparison }
 *
 * The `href` is that plan's own checkout route
 * (`/api/pay/checkout?plan=<tier id>`), so a button that names a paid
 * plan always goes straight to that plan's checkout.
 */
import { getEntryOffer } from "./pricing";

export type EntryOffer = ReturnType<typeof getEntryOffer>;

/**
 * The single entry offer, read from the pricing contract.
 * Returns `null` only if the config has no entry offer recorded.
 */
export function entryOffer(): EntryOffer | null {
  return getEntryOffer();
}

export { getEntryOffer };
