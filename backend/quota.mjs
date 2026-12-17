/* Free and paid limits.

   The pricing contract sets every allowance — the browser tool runs with no count, Standard 110
   cloud images a month, Pro 480, the Cloud pack 200 that never expire — and this module enforces
   exactly those numbers, so a page and the counter can never disagree. An unlimited plan has no
   limit to count against; a pack counts for life and never resets with the month. */

import { findRecordByColumn, createRecord, updateRecord } from "./store.mjs";
import { entitlementsFor } from "./entitlements.mjs";

function monthKey() {
  return new Date().toISOString().slice(0, 7); /* 2026-12 */
}

export async function quotaFor(env, email) {
  const key = monthKey();
  if (!email) {
    return { allowed: true, used: 0, limit: null, tierId: "free", anonymous: true, unlimited: true };
  }
  const user = await findRecordByColumn(env, "users", "email", email).catch(() => null);
  const ent = user?.tier_id ? entitlementsFor(user.tier_id) : entitlementsFor("free");
  if (ent.unlimited) {
    return { allowed: true, used: 0, limit: null, tierId: ent.tierId, unlimited: true };
  }
  const row = await findRecordByColumn(env, "usage", "email", email).catch(() => null);
  if (ent.pack) {
    /* A pack never resets: the count is the buyer's lifetime total, kept in one row. */
    const used = row ? Number(row.images || 0) : 0;
    return {
      allowed: used < ent.monthlyImages,
      used,
      limit: ent.monthlyImages,
      tierId: ent.tierId,
      remaining: Math.max(0, ent.monthlyImages - used),
      resetAt: null,
      pack: true,
    };
  }
  const used = row && row.month === key ? Number(row.images || 0) : 0;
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
  const user = await findRecordByColumn(env, "users", "email", email).catch(() => null);
  const ent = user?.tier_id ? entitlementsFor(user.tier_id) : entitlementsFor("free");
  if (!ent.unlimited) {
    const key = ent.pack ? "pack" : monthKey();
    const row = await findRecordByColumn(env, "usage", "email", email).catch(() => null);
    if (row && (ent.pack || row.month === key)) {
      await updateRecord(env, "usage", { email, month: row.month }, { images: Number(row.images || 0) + 1 }).catch(() => {});
    } else {
      await createRecord(env, "usage", { email, month: key, images: 1 }).catch(() => {});
    }
  }
  await createRecord(env, "events", {
    type: "generate",
    email,
    payload: JSON.stringify({ ...detail, at: new Date().toISOString() }),
  }).catch(() => {});
}
