/* The API the pages call.

   Route table (see .shipsite/plan/backend-contract.md):
     GET  /api/health            liveness
     GET  /api/pay/plan          the pricing contract + prices + entry offer
     POST /api/generate          the one metered route: session, quota, provider
     POST /api/contact           the contact page's form
     POST /api/events            the selling funnel (price_view, cta_click, …)
     POST /api/pay/checkout      a checkout session, redirected to the provider
     GET  /api/pay/status        keys bound? live or test?
     POST /api/pay/webhook       the provider's signed purchase/refund events
     GET  /api/pay/portal        the billing portal for a signed-in buyer
     GET  /api/auth/config       is sign-in ready?
     GET  /api/auth/google/start send the browser to Google
     GET  /api/auth/google/callback turn the code into a session
     GET  /api/auth/me           the signed-in account
     POST /api/auth/logout       end the session

   Nothing here trusts a header: the plan's contract, the quota and the
   entitlements all read the site's own database and its own price list. */

import { json, corsHeaders } from "./http.mjs";
import { siteEventRoute } from "./site-events.mjs";
import { signConfig, authStart, authCallback, authMe, authLogout } from "./auth.mjs";
import { contactRoute } from "./contact.mjs";
import { eventRoute } from "./events.mjs";
import { handleGenerate } from "./generate.mjs";
import {
  payStatus,
  checkoutRedirect,
  handleWebhook,
  payPortal,
} from "./pay.mjs";

const MAX_BODY = 12 * 1024 * 1024; /* the prompt plus one image at 4 MP */

async function readJson(request) {
  const length = Number(request.headers.get("content-length") || 0);
  if (length > MAX_BODY) return { tooLarge: true };
  try {
    const body = await request.json();
    return { body };
  } catch {
    return { bad: true };
  }
}

function withCors(response, request) {
  const origin = new URL(request.url).origin;
  const headers = new Headers(response.headers);
  Object.entries(corsHeaders(origin)).forEach(([k, v]) => headers.set(k, v));
  return new Response(response.body, { status: response.status, headers });
}

function planRoute() {
  /* The pricing contract the pages, the quota and the paywall cards read, so a
     price a visitor sees is the price the checkout charges. */
  return import("./offers.mjs").then(({ PLANS, ENTRY_OFFER, entryOffer }) =>
    json({
      plans: PLANS.map((p) => ({
        id: p.id,
        name: p.name,
        blurb: p.blurb,
        images_per_month: p.images_per_month,
        priority: p.priority,
        watermark_free: p.watermark_free,
        monthly: p.monthly,
        annual: p.annual,
        features: p.features,
        featured: p.featured,
        cta: p.cta,
      })),
      entryOffer: ENTRY_OFFER,
      currency: "USD",
      ...entryOffer(),
    }),
  );
}

export default async function apiRouter(request, env, ctx) {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;

  if (method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders(url.origin) });
  }

  let response;

  if (path === "/api/health" && method === "GET") {
    response = json({ ok: true, service: "z-image" });
  } else if (path === "/api/pay/plan" && method === "GET") {
    response = await planRoute();
  } else if (path === "/api/generate" && (method === "POST" || method === "GET")) {
    /* The tool posts a prompt and then polls the job id it was given. */
    if (method === "POST") {
      const { body, tooLarge, bad } = await readJson(request);
      if (tooLarge) response = json({ error: "payload_too_large", message: "That image is too large to send." }, 413);
      else if (bad) response = json({ error: "bad_json", message: "Send the request as JSON." }, 400);
      else response = await handleGenerate(new Request(request.url, { method: "POST", body: JSON.stringify(body) }), env);
    } else {
      response = await handleGenerate(request, env);
    }
  } else if (path === "/api/contact" && method === "POST") {
    const { body, bad } = await readJson(request);
    if (bad) response = json({ error: "bad_json", message: "Send the message as JSON." }, 400);
    else response = await contactRoute(body, env, request);
  } else if (path === "/api/events" && method === "POST") {
    const { body, bad } = await readJson(request);
    if (bad) response = json({ error: "bad_json" }, 400);
    else response = await eventRoute(body, env);
  } else if (path === "/api/_site/events" && method === "POST") {
    /* The site's event record (owner-accounts.md → Events): the kit's POSTs
       reach the shipsite_events table in this site's D1. */
    const { body, bad } = await readJson(request);
    if (bad) response = json({ ok: false, error: "bad_json" }, 400);
    else response = await siteEventRoute(body, env);
  } else if (path === "/api/pay/status" && method === "GET") {
    response = await payStatus(env);
  } else if (path === "/api/pay/checkout" && method === "POST") {
    const { body, bad } = await readJson(request);
    if (bad) response = json({ error: "bad_json", message: "Send the plan as JSON." }, 400);
    else {
      /* checkoutRedirect reads plan/interval/period from the query, so the
         POST body is carried over as one. */
      const u = new URL(request.url);
      for (const key of ["plan", "interval", "period"]) {
        if (body && body[key] != null) u.searchParams.set(key, String(body[key]));
      }
      response = await checkoutRedirect(new Request(u.toString()), env);
    }
  } else if (path === "/api/pay/checkout" && method === "GET") {
    /* The pricing page's buy links are plain <a href> so the browser leaves at
       once; they carry plan, interval and period in the query. */
    response = await checkoutRedirect(request, env);
  } else if (path === "/api/pay/webhook" && method === "POST") {
    /* handleWebhook reads the signed body itself; it must be the only reader. */
    response = await handleWebhook(request, env);
  } else if (path === "/api/pay/portal" && method === "GET") {
    response = await payPortal(request, env);
  } else if (path === "/api/auth/config" && method === "GET") {
    response = signConfig(env);
  } else if (path === "/api/auth/google/start" && method === "GET") {
    response = await authStart(request, env);
  } else if (path === "/api/auth/google/callback" && method === "GET") {
    response = await authCallback(request, env);
  } else if (path === "/api/auth/me" && method === "GET") {
    response = await authMe(request, env);
  } else if (path === "/api/auth/logout" && method === "POST") {
    response = await authLogout(request, env);
  } else {
    response = json({ error: "not_found", message: "No such route." }, 404);
  }

  return withCors(response, request);
}
