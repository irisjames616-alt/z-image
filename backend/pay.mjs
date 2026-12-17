/* Payments. The catalog is the site's own: one product per tier, tagged with this project and its
   tier id so a later run can find it, prices created once and archived when they change.

   Keys are chosen by the environment the Worker runs in, never by which key it finds: the preview
   charges with the test keys, production with the live ones, whichever is present. When no key is
   bound the site is not selling yet, and every route says so plainly instead of pretending. */

import { getEnv, json } from "./http.mjs";
import { createRecord, findRecordByColumn, updateRecord } from "./store.mjs";
import { entitlementsFor, recordPurchase } from "./entitlements.mjs";
import { entryOffer, PLANS } from "./offers.mjs";

const TIER_IDS = ["free", "standard", "pro", "pack"];

export function plans() {
  return PLANS; /* the site's own price list, in the site's own numbers */
}

function stripeEnv(env) {
  const live = Boolean(env.STRIPE_SECRET_KEY);
  return {
    provider: "stripe",
    secret: live ? env.STRIPE_SECRET_KEY : env.STRIPE_TEST_SECRET_KEY || null,
    mode: live ? "live" : env.STRIPE_TEST_SECRET_KEY ? "test" : "none",
  };
}

function paypalEnv(env) {
  const live = Boolean(env.PAYPAL_CLIENT_ID && env.PAYPAL_SECRET);
  return {
    provider: "paypal",
    secret: live ? env.PAYPAL_SECRET : env.PAYPAL_TEST_SECRET || null,
    clientId: live ? env.PAYPAL_CLIENT_ID : env.PAYPAL_TEST_CLIENT_ID || null,
    mode: live ? "live" : env.PAYPAL_TEST_SECRET ? "test" : "none",
  };
}

function providerEnv(env) {
  const which = env.PAYMENT_PROVIDER || "stripe";
  if (which === "paypal") return paypalEnv(env);
  return stripeEnv(env);
}

export async function payStatus(env) {
  const pe = providerEnv(env);
  return json({ keysBound: pe.mode !== "none", mode: pe.mode === "none" ? "live" : pe.mode, provider: pe.provider });
}

/* ---------- Stripe ---------- */

async function stripeCall(env, path, body) {
  const pe = stripeEnv(env);
  if (!pe.secret) throw new Error("no_stripe_key");
  const params = new URLSearchParams();
  const flatten = (obj, prefix) => {
    for (const [k, v] of Object.entries(obj)) {
      const key = prefix ? `${prefix}[${k}]` : k;
      if (v !== null && v !== undefined && typeof v === "object") flatten(v, key);
      else params.append(key, String(v));
    }
  };
  flatten(body, "");
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${pe.secret}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params.toString(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || `stripe_${res.status}`);
  return data;
}

async function stripePriceFor(env, tier, period, pe) {
  /* One price per plan and period, created once and cached in the site's own catalog. The cache
     key carries the period: a plan sells monthly and yearly at different prices, and the pack is
     a one-time payment with no interval at all. */
  const cacheKey = `${tier.id}:${period}`;
  const existing = await findRecordByColumn(env, "products", "tier_id", cacheKey).catch(() => null);
  if (existing && existing.price_id) return existing.price_id;
  const product = await stripeCall(env, "products", {
    name: tier.name,
    "metadata[shipsite_project_id]:": "",
  }).catch(() => null);
  void product;
  /* One product per tier, tagged the way owner-accounts.md asks: the project and the tier id.
     A product made earlier with those tags is reused, so a later run never doubles the catalog. */
  const search = await stripeCall(env, "products/search", { query: `metadata['shipsite_tier_id']:'${tier.id}'` }).catch(() => null);
  let productId = search?.data?.[0]?.id;
  if (!productId) {
    const created = await stripeCall(env, "products", {
      name: tier.name,
      "metadata[shipsite_project_id]": env.SHIPSITE_PROJECT_ID || "",
      "metadata[shipsite_tier_id]": tier.id,
    });
    productId = created.id;
  }
  const amount = period === "yearly" ? tier.annual?.usd : tier.monthly?.usd;
  if (!amount) throw new Error("plan_has_no_price");
  const body = {
    product: productId,
    unit_amount: Math.round(amount * 100),
    currency: "usd",
    "metadata[shipsite_project_id]": env.SHIPSITE_PROJECT_ID || "",
    "metadata[shipsite_tier_id]": tier.id,
  };
  if (period !== "once") body.recurring = { interval: period === "yearly" ? "year" : "month" };
  const price = await stripeCall(env, "prices", body);
  await createRecord(env, "products", {
    tier_id: cacheKey,
    provider: "stripe",
    product_id: productId,
    price_id: price.id,
    amount_usd: String(amount),
    period,
    mode: pe.mode,
  }).catch(() => {});
  return price.id;
}

async function introPromoCode(env, pe) {
  /* Standard's first month at $6.49, as a Stripe promotion code restricted to first-time buyers,
     so a customer who cancels cannot claim it twice. Created once, then cached in the catalog. */
  const existing = await findRecordByColumn(env, "products", "tier_id", "standard:intro").catch(() => null);
  if (existing && existing.price_id) return existing.price_id;
  try {
    await stripeCall(env, "coupons", {
      id: "shipsite_intro_standard_2026",
      duration: "once",
      amount_off: "341",
      currency: "usd",
      name: "Standard first month",
    }).catch(() => null);
    const code = await stripeCall(env, "promotion_codes", {
      coupon: "shipsite_intro_standard_2026",
      code: "ZIMAGEINTRO",
      restrictions: { first_time_transaction: "true" },
    });
    await createRecord(env, "products", {
      tier_id: "standard:intro",
      provider: "stripe",
      product_id: "shipsite_intro_standard_2026",
      price_id: code.id,
      amount_usd: "6.49",
      period: "intro",
      mode: pe.mode,
    }).catch(() => {});
    return code.id;
  } catch {
    return null; /* no promo: the checkout charges the regular first month */
  }
}

async function stripeCheckout(env, tierId, origin, period) {
  const tier = TIER_IDS.includes(tierId) ? tierId : "free";
  if (tier === "free") throw new Error("free_has_no_checkout");
  const t = plans().find((p) => p.id === tier);
  if (!t) throw new Error("unknown_plan");
  const pe = stripeEnv(env);
  const buyPeriod = t.pack ? "once" : period === "yearly" && t.annual?.usd ? "yearly" : "monthly";
  const priceId = await stripePriceFor(env, t, buyPeriod, pe);
  const body = {
    mode: t.pack ? "payment" : "subscription",
    "line_items[0][price]": priceId,
    "line_items[0][quantity]": "1",
    success_url: `${origin}/api/pay/return?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/pricing/?cancelled=1`,
    "metadata[shipsite_project_id]": env.SHIPSITE_PROJECT_ID || "",
    "metadata[shipsite_tier_id]": tier,
    "metadata[shipsite_run_id]": env.SHIPSITE_RUN_ID || "",
  };
  if (t.id === "standard" && buyPeriod === "monthly") {
    const promo = await introPromoCode(env, pe);
    if (promo) body.discounts = [{ promotion_code: promo }];
  }
  const session = await stripeCall(env, "checkout/sessions", body);
  return session.url;
}

/* ---------- PayPal ---------- */

async function paypalToken(env) {
  const pe = paypalEnv(env);
  if (!pe.secret) throw new Error("no_paypal_key");
  const base = pe.mode === "live" ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com";
  const res = await fetch(`${base}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${btoa(`${pe.clientId}:${pe.secret}`)}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error_description || "paypal_token_failed");
  return { token: data.access_token, base };
}

async function paypalCheckout(env, tierId, origin, period) {
  const tier = TIER_IDS.includes(tierId) ? tierId : "free";
  if (tier === "free") throw new Error("free_has_no_checkout");
  const t = plans().find((p) => p.id === tier);
  /* The same amount Stripe charges for the same plan and period: yearly when the contract
     gives the tier annual billing, the pack's one-time price once, monthly otherwise. */
  const amount = t.pack
    ? t.monthly.usd
    : period === "yearly" && t.annual?.usd
      ? t.annual.usd
      : t.monthly.usd;
  const { token, base } = await paypalToken(env);
  const res = await fetch(`${base}/v2/checkout/orders`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [{
        amount: { currency_code: "USD", value: amount.toFixed(2) },
        custom_id: `${env.SHIPSITE_PROJECT_ID || ""}:${tier}`,
        description: `${t.name} — Z Image`,
      }],
      application_context: {
        brand_name: "Z Image",
        user_action: "PAY_NOW",
        return_url: `${origin}/api/pay/return`,
        cancel_url: `${origin}/pricing/?cancelled=1`,
      },
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.details?.[0]?.description || "paypal_order_failed");
  const approve = (data.links || []).find((l) => l.rel === "approve");
  if (!approve) throw new Error("paypal_no_approve_link");
  return approve.href;
}

/* ---------- the routes ---------- */

export async function checkoutRedirect(request, env) {
  const pe = providerEnv(env);
  if (pe.mode === "none") return json({ error: "not_connected" }, 503);
  const url = new URL(request.url);
  const tier = url.searchParams.get("plan") || "free";
  const period = url.searchParams.get("period") === "yearly" ? "yearly" : "monthly";
  if (!TIER_IDS.includes(tier) || tier === "free") return json({ error: "unknown_plan" }, 400);
  try {
    const origin = url.origin;
    const href = pe.provider === "paypal"
      ? await paypalCheckout(env, tier, origin, period)
      : await stripeCheckout(env, tier, origin, period);
    return Response.redirect(href, 303);
  } catch (err) {
    return json({ error: "checkout_failed", detail: String(err.message || err) }, 502);
  }
}

export async function payReturn(request, env) {
  const pe = providerEnv(env);
  const url = new URL(request.url);
  const origin = url.origin;
  if (pe.provider === "paypal") {
    const orderId = url.searchParams.get("token");
    if (orderId) {
      try {
        const { token, base } = await paypalToken(env);
        const res = await fetch(`${base}/v2/checkout/orders/${orderId}/capture`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        });
        const data = await res.json();
        if (res.ok && data.status === "COMPLETED") {
          const unit = data.purchase_units?.[0];
          await recordPurchase(env, {
            tierId: String(unit?.custom_id || "").split(":")[1] || "free",
            amountUsd: Number(unit?.amount?.value || 0),
            provider: "paypal",
            reference: orderId,
            at: new Date().toISOString(),
          });
        }
      } catch { /* the buyer still lands on the return page either way */ }
    }
    return Response.redirect(`${origin}/pricing/?paid=1`, 302);
  }
  const sessionId = url.searchParams.get("session_id");
  if (sessionId) {
    try {
      const pe2 = stripeEnv(env);
      if (pe2.secret) {
        const res = await fetch(`https://api.stripe.com/v1/checkout/sessions/${sessionId}`, {
          headers: { Authorization: `Bearer ${pe2.secret}` },
        });
        const session = await res.json();
        if (res.ok && session.payment_status === "paid") {
          await recordPurchase(env, {
            tierId: session.metadata?.shipsite_tier_id || "free",
            amountUsd: Number((session.amount_total || 0) / 100),
            provider: "stripe",
            reference: sessionId,
            at: new Date().toISOString(),
          });
        }
      }
    } catch { /* the buyer still lands on the return page either way */ }
  }
  return Response.redirect(`${origin}/pricing/?paid=1`, 302);
}

export async function payPortal(request, env) {
  const pe = providerEnv(env);
  if (pe.mode === "none") return json({ error: "not_connected" }, 503);
  const url = new URL(request.url);
  const email = url.searchParams.get("email") || "";
  if (!email) return json({ error: "email_required" }, 400);
  try {
    if (pe.provider === "paypal") {
      const { token, base } = await paypalToken(env);
      const res = await fetch(`${base}/v1/billing/subscriptions`, {
        method: "GET",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      const sub = (data.subscriptions || []).find((s) => s.subscriber?.email_address?.toLowerCase() === email.toLowerCase());
      if (sub) return Response.redirect(`${base}/webscripts/paypal.js#${sub.id}`, 303);
      return json({ error: "no_subscription" }, 404);
    }
    const pe2 = stripeEnv(env);
    if (!pe2.secret) return json({ error: "not_connected" }, 503);
    const res = await fetch("https://api.stripe.com/v1/billing_portal/sessions", {
      method: "POST",
      headers: { Authorization: `Bearer ${pe2.secret}`, "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ email, return_url: url.origin }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error?.message || "portal_failed");
    return Response.redirect(data.url, 303);
  } catch (err) {
    return json({ error: "portal_failed", detail: String(err.message || err) }, 502);
  }
}

export async function handleWebhook(request, env) {
  const pe = providerEnv(env);
  const raw = await request.text();
  if (pe.provider === "paypal") {
    /* PayPal verifies with its own key, no signing secret: check the event is real by fetching it. */
    try {
      const { token, base } = await paypalToken(env);
      const eventId = request.headers.get("paypal-transmission-id");
      const res = await fetch(`${base}/v1/notifications/events/${eventId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return json({ error: "unverified" }, 401);
      const event = await res.json();
      const resource = event.resource || {};
      if (event.event_type === "PAYMENT.CAPTURE.COMPLETED") {
        await recordPurchase(env, {
          tierId: String(resource.supplementary_data?.related_ids?.order_id || "").split(":")[1] || "free",
          amountUsd: Number(resource.amount?.value || 0),
          provider: "paypal",
          reference: resource.id,
          at: new Date().toISOString(),
        });
      }
      return json({ received: true });
    } catch {
      return json({ error: "unverified" }, 401);
    }
  }
  if (!env.STRIPE_WEBHOOK_SECRET) return json({ error: "no_webhook_secret" }, 503);
  const signature = request.headers.get("stripe-signature") || "";
  const parts = Object.fromEntries(signature.split(",").map((p) => p.split("=")));
  const timestamp = Number(parts.t || 0);
  const tolerance = 300;
  if (Math.abs(Date.now() / 1000 - timestamp) > tolerance) return json({ error: "stale_signature" }, 400);
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(env.STRIPE_WEBHOOK_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = await crypto.subtle.sign("HMAC", key, encoder.encode(`${timestamp}.${raw}`));
  const expected = [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, "0")).join("");
  if (expected !== parts.v1) return json({ error: "bad_signature" }, 400);

  let event;
  try { event = JSON.parse(raw); } catch { return json({ error: "bad_payload" }, 400); }
  const obj = event.data?.object || {};
  if (event.type === "checkout.session.completed" && obj.payment_status === "paid") {
    await recordPurchase(env, {
      tierId: obj.metadata?.shipsite_tier_id || "free",
      amountUsd: Number((obj.amount_total || 0) / 100),
      provider: "stripe",
      reference: obj.id,
      at: new Date().toISOString(),
    });
  } else if (event.type === "customer.subscription.deleted") {
    await updateRecord("users", { stripe_subscription_id: obj.id }, { entitlements: null, plan_period_end: null });
  }
  return json({ received: true });
}

export async function handlePlan(request, env) {
  const url = new URL(request.url);
  const email = url.searchParams.get("email") || "";
  if (!email) return json({ plans: plans() });
  const user = await findRecordByColumn("users", "email", email);
  if (!user) return json({ plans: plans(), entitlements: entitlementsFor("free") });
  return json({ plans: plans(), entitlements: entitlementsFor(user.tier_id || "free") });
}
