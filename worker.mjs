/* Z Image's Worker: the built pages, and the API routes the pages call.

   Read every route before you trust any description of it — including this one.
   Routing is by pathname; /api/… goes to backend/api-router.mjs, everything
   else to the static export with its transport rules (https redirect, slash
   redirect, hashed-asset cache, preview noindex, security headers). */

import pageRouter from "./backend/page-router.mjs";
import apiRouter from "./backend/api-router.mjs";

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const host = (url.hostname || "").toLowerCase();
    const isLocal =
      host === "localhost" ||
      host.endsWith(".localhost") ||
      host === "127.0.0.1" ||
      host === "::1" ||
      host === "[::1]";

    /* https_redirect: plain http becomes https, keeping method and body (a
       webhook keeps both). Never for localhost or an IP, never a loop. */
    if (!isLocal && url.protocol === "http:") {
      const status = request.method === "GET" || request.method === "HEAD" ? 301 : 308;
      url.protocol = "https:";
      return new Response(null, { status, headers: { location: url.toString() } });
    }

    const isApi = url.pathname === "/api" || url.pathname.startsWith("/api/");
    const headers = new Headers({
      "strict-transport-security": "max-age=31536000; includeSubDomains",
      "x-content-type-options": "nosniff",
    });

    if (isApi) {
      try {
        return await apiRouter(request, env, ctx);
      } catch (error) {
        /* The route table is imported at the top of this file; if it ever fails
           to load, fall through to a JSON 500 rather than a blank response. */
        console.error("api error", url.pathname, error && error.message);
        return new Response(JSON.stringify({ error: "internal" }), {
          status: 500,
          headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
        });
      }
    }

    const response = await pageRouter(request, env, ctx);
    const out = new Headers(response.headers);
    headers.forEach((value, key) => out.set(key, value));
    /* production also refuses to be framed */
    if (env.SHIPSITE_ENVIRONMENT === "production") {
      out.set("x-frame-options", "DENY");
    } else {
      /* preview_noindex: no preview page is ever indexed */
      const existing = out.get("x-robots-tag");
      out.set("x-robots-tag", existing ? `${existing}, noindex, nofollow` : "noindex, nofollow");
    }
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers: out });
  },
};

async function apiRouter(request, env, ctx) {
  const mod = await import("./backend/api-router.mjs");
  return mod.default(request, env, ctx);
}
