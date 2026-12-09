/* Small helpers shared by the Worker's routes: the JSON reply every route returns, and the
   origin a redirect is built from. */

export function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...headers,
    },
  });
}

export function redirect(location, status = 303) {
  return new Response(null, { status, headers: { location } });
}

export function html(body, status = 200) {
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Z Image</title></head><body>${body}</body></html>`, {
    status,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

export function getEnv(env, name) {
  const value = env[name];
  if (value === undefined || value === null || value === "") return null;
  return value;
}

export function corsHeaders(origin) {
  return {
    "access-control-allow-origin": origin || "*",
    "access-control-allow-credentials": "true",
    "access-control-allow-headers": "content-type",
    "access-control-allow-methods": "GET,POST,OPTIONS",
  };
}
