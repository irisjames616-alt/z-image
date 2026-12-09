/* The image generation route.

   The engine is a model behind an API key the owner adds in Studio (LLM_API_KEY on the Worker).
   The contract names the host this site's plan chose, so the Worker calls that host and nothing
   else: no free or keyless service stands in for it. When the key is not there yet the route
   answers 503 and the tool shows its not-connected state — the feature stays wired to turn on by
   itself the moment the key arrives. */

import { json } from "./http.mjs";
import { consumeQuota, quotaFor } from "./quota.mjs";

/* Alibaba Cloud Model Studio (the plan's Z-Image Turbo provider) in its
   OpenAI-compatible mode: POST /v1/images/generations, response in the
   OpenAI shape. GZIMAGE_BASE_URL overrides the host for testing only; the
   default is the host the plan approved. */
const API_HOST = (typeof process !== "undefined" && process.env?.GZIMAGE_BASE_URL) || "https://dashscope.aliyuncs.com/compatible-mode/v1";
const MODEL = "gpt-image-1";
const SIZE_BY_RATIO = { square: "1024x1024", portrait: "1024x1536", landscape: "1536x1024" };
const RATIOS = new Set(Object.keys(SIZE_BY_RATIO));

export async function handleGenerate(request, env) {
  if (!env.LLM_API_KEY) return json({ error: "api_key_missing" }, 503);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid_request" }, 400);
  }
  const prompt = String(body.prompt || "").trim();
  if (!prompt) return json({ error: "prompt_required" }, 400);
  if (prompt.length > 4000) return json({ error: "prompt_too_long" }, 400);

  const ratio = RATIOS.has(body.aspect_ratio) ? body.aspect_ratio : "square";
  const email = body.email ? String(body.email).trim().toLowerCase() : null;

  const quota = await quotaFor(env, email);
  if (!quota.allowed) return json({ error: "quota_exhausted", ...quota }, 409);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60_000);
  try {
    const res = await fetch(`${API_HOST}/images/generations`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.LLM_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL,
        prompt,
        size: SIZE_BY_RATIO[ratio],
        n: 1,
      }),
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const message = data.error?.message || `upstream_${res.status}`;
      if (res.status === 429) return json({ error: "usage_exhausted", detail: message }, 429);
      return json({ error: "upstream_error", detail: message }, 502);
    }
    const b64 = data.data?.[0]?.b64_json;
    const remote = data.data?.[0]?.url;
    if (!b64 && !remote) return json({ error: "upstream_empty" }, 502);

    await consumeQuota(env, email, { prompt, ratio });

    return json({
      url: b64 ? `data:image/png;base64,${b64}` : remote,
      id: `img_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
      width: SIZE_BY_RATIO[ratio].split("x")[0],
      height: SIZE_BY_RATIO[ratio].split("x")[1],
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    });
  } catch (err) {
    if (err.name === "AbortError") return json({ error: "upstream_timeout" }, 504);
    return json({ error: "upstream_unreachable", detail: String(err.message || err) }, 502);
  } finally {
    clearTimeout(timer);
  }
}
