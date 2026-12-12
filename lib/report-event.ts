/* The site's one measurement helper: the site's events reach the site's own record
   (POST /api/_site/events → the shipsite_events table in its D1) at the moment
   each one happens, never on page load.

   The kit (components/SiteEvents.tsx → lib/shipsite-events.ts) watches what the
   platform can see itself — the tool frame's data-state, a[download], a page
   navigation — and reports page_view, task_start, task_complete and export on
   its own. The site's own steps it cannot see are reported here, at the moment
   they happen:

     checkout  a click on the site's own checkout link (the free-first launch has none; it reports when payments are on)
     purchase  the Worker's signed webhook accepted a payment (backend/pay.mjs)

   Nothing here ever reports on page load. The payload is exactly what
   owner-accounts.md's Events section names: { name, path, props, sid }.

   sendBeacon keeps the report alive across navigation (a purchase page the
   browser leaves at once); fetch with keepalive is its fallback, so a failed
   report is a missed event, never a broken page. */
export type SiteEventProps = Record<string, string | number | boolean>;

const ROUTE = "/api/_site/events";
const NAME = /^[a-z][a-z0-9_]{1,39}$/;

/** Report one event to the site's own record. Never throws, never blocks the page. */
export function reportEvent(name: string, props: SiteEventProps = {}): void {
  if (typeof window === "undefined" || !NAME.test(name)) return;
  const path = window.location.pathname || "/";
  const payload = JSON.stringify({ name, path, props });
  try {
    if (window.navigator?.sendBeacon?.(ROUTE, new Blob([payload], { type: "application/json" }))) return;
  } catch { /* falls through to fetch */ }
  try {
    window
      .fetch(ROUTE, { method: "POST", body: payload, keepalive: true, headers: { "content-type": "application/json" } })
      .then((response: Response) => response.body?.cancel())
      .catch(() => undefined);
  } catch { /* the page keeps working */ }
}
