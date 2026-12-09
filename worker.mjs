/* The site's Worker: serves the built pages and answers the site's own /api routes.

   Each route a page calls is a small module under backend/, imported here and run against the
   bound D1 database. The contract each one answers is .shipsite/plan/backend-contract.md.

   Every request a visitor makes that the Worker can see is recorded as an event, so the funnel
   (paywall_shown, price_view, cta_click, first_paid_use) is read from the same store. */

import { json, corsHeaders, getEnv } from "./backend/http.mjs";
import { signConfig, authStart, authCallback, authMe, authLogout } from "./backend/auth.mjs";
import { handleContact } from "./backend/contact.mjs";
import { handleGenerate } from "./backend/generate.mjs";
import { quotaFor } from "./backend/quota.mjs";
import { payPlan, payCheckout, payReturn, payPortal, payWebhook, payStatus } from "./backend/pay.mjs";
import { createRecord } from "./backend/store.mjs";

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(url.origin) });
    }

    // --- the site's own API -------------------------------------------------
    try {
      if (path === "/api/_site/contact") {
        if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
        return await handleContact(request, env);
      }
      if (path === "/api/generate") {
        if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
        return await handleGenerate(request, env);
      }
      if (path === "/api/quota") {
        const email = url.searchParams.get("email") || request.headers.get("x-zimage-email") || "";
        return await quotaFor(env, email);
      }
      if (path === "/api/auth/config") return signConfig(env);
      if (path === "/api/auth/google/start") return await authStart(request, env);
      if (path === "/api/auth/google/callback") return await authCallback(request, env);
      if (path === "/api/auth/me") return await authMe(request, env);
      if (path === "/api/auth/logout") return await authLogout(request, env);
      if (path === "/api/pay/plan") return await payPlan(request, env);
      if (path === "/api/pay/status") return await payStatus(request, env);
      if (path === "/api/pay/checkout") return await payCheckout(request, env);
      if (path === "/api/pay/return") return await payReturn(request, env);
      if (path === "/api/pay/portal") return await payPortal(request, env);
      if (path === "/api/pay/webhook") return await payWebhook(request, env);
      if (path === "/api/_site/event") {
        if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
        const body = await request.json().catch(() => ({}));
        await createRecord(env, "events", {
          type: String(body.type || "unknown").slice(0, 60),
          email: body.email || null,
          payload: JSON.stringify(body).slice(0, 4000),
        }).catch(() => null);
        return json({ ok: true });
      }
    } catch (err) {
      return json({ error: "server_error", detail: String(err && err.message ? err.message : err) }, 500);
    }

    return env.ASSETS.fetch(request);
  },
};
