/* The site's event record (owner-accounts.md → Events): POST /api/_site/events
   writes one row into shipsite_events in this site's D1. The kit's own
   data-attribute watches (components/SiteEvents.tsx) post here, so every
   visitor touch the site itself can see is recorded.

   A report is never required for the page to work: an unknown name is a 400
   (QA's route probe sends a probe event to prove the route exists) and a write
   that fails answers 202 with recorded:false, so a failed report is a missed
   event, never a broken page.

   The row carries the owner's analytics configuration path (analyticsTags in
   lib/site-config.json) so a later write can report which tags a visitor's
   data would go to; no tag id or script is invented here. */

import { json } from "./http.mjs";

/* owner-accounts.md Events: "id evt_ + 16 hex". */
function eventId() {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let hex = "";
  for (const byte of bytes) hex += byte.toString(16).padStart(2, "0");
  return `evt_${hex}`;
}

/* The names the site reports (see lib/report-event.ts). */
const KNOWN = new Set(["page_view", "task_start", "task_complete", "export", "checkout", "purchase"]);

/* The site's analytics tags, read the way the build reads them
   (scripts/csp-script-hosts.mjs): undefined-safe, never a placeholder. The
   config lives in the source tree beside this Worker. */
let configPromise = null;
function analyticsTags() {
  if (!configPromise) {
    configPromise = import("../lib/site-config.json", { with: { type: "json" } })
      .then((module) => (module.default && module.default.analyticsTags ? module.default.analyticsTags : null))
      .catch(() => null);
  }
  return configPromise;
}

export async function siteEventRoute(body, env) {
  const name = typeof body?.name === "string" ? body.name : "";
  if (!KNOWN.has(name) || !/^[a-z][a-z0-9_]{1,39}$/.test(name)) {
    return json({ ok: false, error: "unknown_event" }, 400);
  }
  const path = typeof body?.path === "string" && body.path.startsWith("/") ? body.path.slice(0, 200) : "/";
  const rawProps = body && typeof body.props === "object" && body.props && !Array.isArray(body.props) ? body.props : {};
  let props = {};
  try {
    props = JSON.stringify(rawProps).slice(0, 2000);
    props = JSON.parse(props);
  } catch {
    props = {};
  }

  const row = {
    id: eventId(),
    name,
    path,
    props: JSON.stringify(props),
    occurred_at: new Date().toISOString(),
  };

  /* Never hold up the page: a failed write is a missed event, not an error. */
  try {
    const { db } = await import("./store.mjs");
    await db(env)
      .prepare("INSERT INTO shipsite_events (id, name, path, props, occurred_at) VALUES (?, ?, ?, ?, ?)")
      .bind(row.id, row.name, row.path, row.props, row.occurred_at)
      .run();
  } catch (error) {
    console.error("site event write failed", name, error && error.message);
    return json({ ok: true, recorded: false, analyticsTags: await analyticsTags() }, 202);
  }
  return json({ ok: true, recorded: true, analyticsTags: await analyticsTags() }, 202);
}
