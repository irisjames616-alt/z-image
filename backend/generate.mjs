/* The image generation route.

   The engine is a model behind an API key the owner adds in Studio (ZIMAGE_API_KEY on the Worker).
   The contract names the host this site's plan chose, so the Worker calls that host and nothing
   else: no free or keyless service stands in for it. When the key is not there yet the route
   answers 503 and the tool shows its not-connected state — the feature stays wired to turn on by
   itself the moment the key arrives. */

import { json } from "./http.mjs";
import { consumeQuota, quotaFor } from "./quota.mjs";

/* Alibaba Cloud Model Studio (the plan's Z-Image Turbo provider) in its
   OpenAI-compatible mode: POST /v1/images/generations, response in the
   OpenAI shape. ZIMAGE_BASE_URL overrides the host for testing only; the
   default is the host the plan approved. */
const API_HOST =
  (typeof process !== "undefined" && process.env?.ZIMAGE_BASE_URL) ||
  "https://dashscope.aliyuncs.com/compatible-mode/v1";
const MODEL = "z-image-turbo";
const SIZE_BY_RATIO = { square: "1024x1024", portrait: "1024x1536", landscape: "1536x1024" };
const RATIOS = new Set(Object.keys(SIZE_BY_RATIO));

/* The same sizes a visitor can pick in the tool, by the shape of the box. */
const SIZE_BY_SHAPE = { "1024x1024": "square", "1024x1792": "portrait", "1792x1024": "landscape" };

/* The tool's fields, named the way the contract names them. */
function readRequest(body) {
  const prompt = String(body.prompt ?? "").trim();
  const raw = body.size ?? body.aspect_ratio ?? body.ratio ?? "square";
  const ratio =
    SIZE_BY_SHAPE[String(raw)] ||
    (RATIOS.has(String(raw)) ? String(raw) : "square");
  const email = body.email ? String(body.email).trim().toLowerCase() : null;
  return { prompt, ratio, email };
}

function err(code, message, status, extra = {}) {
  return json({ error: code, message, ...extra }, status);
}

/* A job the visitor can poll for: the id the tool already made, or one this route makes. */
const jobs = new Map();

function job(id) {
  return jobs.get(id) || null;
}

function remember(id, patch) {
  const current = jobs.get(id) || { id, status: "queued" };
  const next = { ...current, ...patch, id };
  jobs.set(id, next);
  return next;
}

async function generateOne(env, { prompt, ratio }) {
  const res = await fetch(`${API_HOST}/images/generations`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.ZIMAGE_API_KEY}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ model: MODEL, prompt, size: SIZE_BY_RATIO[ratio], n: 1 }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = data.error?.message || `upstream_${res.status}`;
    if (res.status === 429) return { error: "usage_exhausted", message, status: 429 };
    return { error: "upstream_error", message, status: 502 };
  }
  const b64 = data.data?.[0]?.b64_json;
  const remote = data.data?.[0]?.url;
  if (!b64 && !remote) return { error: "upstream_empty", message: "The provider returned no image.", status: 502 };
  return { url: b64 ? `data:image/png;base64,${b64}` : remote };
}

export async function handleGenerate(request, env) {
  const url = new URL(request.url);

  /* The tool polls a job it started: GET /api/generate?id=… */
  if (request.method === "GET") {
    const id = url.searchParams.get("id") || "";
    const found = id ? job(id) : null;
    if (!found) return json({ error: "not_found", message: "No such job." }, 404);
    if (found.status === "done") {
      return json({ image_url: found.url, status: "done", remaining: found.remaining ?? null });
    }
    if (found.status === "error") {
      return json({ error: { code: found.error, message: found.message }, status: "error" }, 502);
    }
    return json({ status: found.status, remaining: found.remaining ?? null });
  }

  if (!env.ZIMAGE_API_KEY) {
    return err("api_key_missing", "This tool is not connected yet.", 503);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return err("invalid_request", "Send the request as JSON.", 400);
  }
  const { prompt, ratio, email } = readRequest(body);
  if (!prompt) return err("prompt_required", "Write what you want to see.", 400);
  if (prompt.length > 4000) return err("prompt_too_long", "That prompt is too long.", 400);

  const quota = await quotaFor(env, email);
  if (!quota.allowed) {
    return err("quota_exhausted", "You have used this month's images.", 409, quota);
  }

  const id = String(body.id || `j_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`);
  remember(id, { status: "queued", ratio, prompt });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60_000);
  try {
    const result = await generateOne(env, { prompt, ratio });
    if (result.error) {
      remember(id, { status: "error", error: result.error, message: result.message });
      return err(result.error, result.message, result.status);
    }
    await consumeQuota(env, email, { prompt, ratio });
    const remaining = quota.remaining === undefined ? null : Math.max(0, quota.remaining - 1);
    remember(id, { status: "done", url: result.url, remaining });
    return json({
      id,
      url: result.url,
      image_url: result.url,
      status: "done",
      remaining,
      width: SIZE_BY_RATIO[ratio].split("x")[0],
      height: SIZE_BY_RATIO[ratio].split("x")[1],
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    });
  } catch (error) {
    if (error?.name === "AbortError") {
      remember(id, { status: "error", error: "upstream_timeout", message: "The provider took too long." });
      return err("upstream_timeout", "The provider took too long.", 504);
    }
    remember(id, { status: "error", error: "upstream_unreachable", message: String(error?.message || error) });
    return err("upstream_unreachable", String(error?.message || error), 502);
  } finally {
    clearTimeout(timer);
  }
}
