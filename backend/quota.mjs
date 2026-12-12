/* Free and paid limits.

   The plan's contract sets the free allowance at 10 images a month, which the site states on the
   pricing page and enforces here; the paid tiers' allowances come from the same place the pages
   read them, so a page and the counter can never disagree. */

import { findRecordByColumn, createRecord, updateRecord } from "./store.mjs";
import { entitlementsFor } from "./entitlements.mjs";

function monthKey() {
  return new Date().toISOString().slice(0, 7); /* 2026-12 */
}

export async function quotaFor(env, email) {
  const key = monthKey();
  if (!email) {
    const free = entitlementsFor("free");
    return { allowed: true, used: 0, limit: free.monthlyImages, tierId: "free", anonymous: true };
  }
  const row = await findRecordByColumn("usage", "email", email).catch(() => null);
  const used = row && row.month === key ? Number(row.images || 0) : 0;
  const user = await findRecordByColumn("users", "email", email).catch(() => null);
  const ent = user?.tier_id ? entitlementsFor(user.tier_id) : entitlementsFor("free");
  return {
    allowed: used < ent.monthlyImages,
    used,
    limit: ent.monthlyImages,
    tierId: ent.tierId,
    remaining: Math.max(0, ent.monthlyImages - used),
    resetAt: `${key}-01T00:00:00.000Z`,
  };
}

export async function consumeQuota(env, email, detail) {
  if (!email) return;
  const key = monthKey();
  const row = await findRecordByColumn("usage", "email", email).catch(() => null);
  if (row && row.month === key) {
    await updateRecord("usage", { email, month: key }, { images: Number(row.images || 0) + 1 }).catch(() => {});
  } else {
    await createRecord("usage", { email, month: key, images: 1 }).catch(() => {});
  }
  await createRecord("events", {
    type: "generate",
    email,
    payload: JSON.stringify({ ...detail, at: new Date().toISOString() }),
  }).catch(() => {});
}
