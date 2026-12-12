/* The selling funnel's own events: price_view, cta_click, paywall_shown,
   first_paid_use and the tool's runs. They are recorded, never faked, and
   never required for the page to work — a failed write returns 202 so a
   visitor's click is never held up by analytics. */

import { json } from "./http.mjs";

const KNOWN = new Set([
  "price_view",
  "cta_click",
  "paywall_shown",
  "first_paid_use",
  "tool_run",
  "sign_in",
  "purchase",
]);

export async function eventRoute(body, env) {
  const type = typeof body?.type === "string" ? body.type.slice(0, 60) : "";
  if (!type || !KNOWN.has(type)) {
    return json({ ok: false, error: "unknown_event" }, 400);
  }
  const payload = body && typeof body.payload === "object" && body.payload ? body.payload : {};
  try {
    const { insertEvent } = await import("./store.mjs");
    await insertEvent(env, type, { ...payload, at: new Date().toISOString() });
  } catch (error) {
    console.error("event write failed", type, error && error.message);
    return json({ ok: true, recorded: false }, 202);
  }
  return json({ ok: true, recorded: true }, 202);
}
