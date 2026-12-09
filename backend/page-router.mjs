/* The static export, served with the site's transport rules.

   Every page and every asset the build wrote under dist/ is read from the
   Worker's own KV-backed asset binding (env.ASSETS) or the file system in
   local dev. On top of that: the slash redirect, the hashed-asset cache
   header, and a real 404 page for anything the export does not hold. */

const HTML_TYPES = { ".html": "text/html; charset=utf-8" };
const STATIC_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".pdf": "application/pdf",
  ".wasm": "application/wasm",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".mp4": "video/mp4",
  ".webmanifest": "application/manifest+json",
};

function typeFor(path) {
  const dot = path.lastIndexOf(".");
  if (dot < 0) return null;
  return STATIC_TYPES[path.slice(dot).toLowerCase()] || HTML_TYPES[path.slice(dot).toLowerCase()] || null;
}

function isHashed(path) {
  return path.startsWith("/_next/static/");
}

function notFoundPage() {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Page not found — Z Image</title>
<style>
:root{color-scheme:light dark}
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;
  font:16px/1.6 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  background:#fbfaf8;color:#1c1917;padding:24px}
main{max-width:34rem;text-align:left}
h1{font-size:1.75rem;line-height:1.2;margin:0 0 .5rem;letter-spacing:-.01em}
p{margin:0 0 1rem;color:#57534e}
a{color:#1c1917;text-underline-offset:3px}
a:focus-visible,button:focus-visible{outline:2px solid #1c1917;outline-offset:3px;border-radius:4px}
@media (prefers-color-scheme:dark){
  body{background:#121110;color:#f5f5f4}
  p{color:#a8a29e}
  a{color:#f5f5f4}
}
</style></head>
<body><main>
<h1>That page isn't here</h1>
<p>The address may have changed, or the link may be out of date. The generator is one click away.</p>
<p><a href="/">Back to Z Image</a></p>
</main></body></html>`;
}

async function readAsset(request, path, env) {
  /* env.ASSETS is the built site (wrangler's assets binding, or the dist
     folder in local dev). A request without a trailing slash for a page the
     export holds gets the 308 first, so this is only ever asked for the
     address the visitor actually typed. */
  if (env.ASSETS && typeof env.ASSETS.fetch === "function") {
    return env.ASSETS.fetch(request);
  }
  return null;
}

export default async function pageRouter(request, env) {
  const url = new URL(request.url);
  let path = decodeURIComponent(url.pathname);

  /* slash_redirect: a page asked for without its trailing slash answers 308
     to the slash form, same origin and query. API routes are not redirected
     (they never reach this router), and a real file keeps its own path. */
  if (!path.endsWith("/") && !path.includes(".")) {
    const candidate = `${path}/`;
    const probe = await readAsset(request, candidate, env);
    if (probe && probe.status === 200) {
      const target = new URL(request.url);
      target.pathname = candidate;
      return new Response(null, { status: 308, headers: { location: target.toString() } });
    }
  }

  if (path !== "/" && path.endsWith("/")) {
    path = `${path}index.html`;
  } else if (path === "/") {
    path = "/index.html";
  }

  let response = await readAsset(request, path, env);
  if (!response || response.status === 404 || response.status === 500) {
    /* Try the directory form before giving up: some asset bindings answer
       /pricing/ directly and some only /pricing/index.html. */
    if (!path.endsWith("index.html")) {
      const alt = await readAsset(request, `${path}/index.html`, env);
      if (alt && alt.status === 200) response = alt;
    }
  }

  if (!response || response.status >= 400) {
    return new Response(notFoundPage(), {
      status: 404,
      headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
    });
  }

  const headers = new Headers(response.headers);
  const type = typeFor(path);
  if (type && !headers.get("content-type")) headers.set("content-type", type);

  /* hashed_asset_cache: content-hashed build files are immutable for a year;
     HTML is never cached that way. */
  if (isHashed(path)) {
    headers.set("cache-control", "public, max-age=31536000, immutable");
  } else if (path.endsWith(".html")) {
    headers.set("cache-control", "no-cache");
  }

  return new Response(response.body, { status: response.status, headers });
}
