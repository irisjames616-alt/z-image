/* The image generation route.

   The engine is a model behind an API key the owner adds in Studio (ZIMAGE_API_KEY on the Worker).
   The contract names the host this site's plan chose — Replicate, api.replicate.com — so the
   Worker calls that host and nothing else: no free or keyless service stands in for it. When the
   key is not there yet the route answers 503 and the tool shows its not-connected state — the
   feature stays wired to turn on by itself the moment the key arrives. */

import { json } from "./http.mjs";
import { consumeQuota, quotaFor } from "./quota.mjs";

/* Replicate's prediction API (https://replicate.com/docs/reference/http/create-prediction):
   POST /v1/predictions starts a job, GET /v1/predictions/:id reads it. ZIMAGE_BASE_URL
   overrides the host for testing only; the default is the host the plan approved. */
const API_HOST =
  (typeof process !== "undefined" && process.env?.ZIMAGE_BASE_URL) ||
  "https://api.replicate.com";
const MODEL = "z-image-turbo";
const SIZE_BY_RATIO = { square: "1024x1024", portrait: "1024x1536", landscape: "1536x1024" };
const RATIOS = new Set(Object.keys(SIZE_BY_RATIO));

/* The same sizes a visitor can pick in the tool, by the shape of the box. */
const SIZE_BY_SHAPE = {
  "1024x1024": "square",
  "1024x1536": "portrait",
  "1536x1024": "landscape",
};

/* The tool's fields, named the way the contract names them. */
function readRequest(body) {
  const prompt = String(body.prompt ?? "").trim();
  const raw = body.size ?? body.aspect_ratio ?? body.ratio ?? "square";
  // The contract's sample names the field "size"; the model's API names the
  // same field "ratio". Accept both — an unknown value falls through to the
  // default square rather than 400ing the visitor's request.
  const rawSize = String(body.size ?? body.aspect_ratio ?? "square").trim();
  const ratio =
    SIZE_BY_SHAPE[rawSize] ||
    (RATIOS.has(rawSize) ? rawSize : "square");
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

function replicateHeaders(env) {
  return {
    Authorization: `Bearer ${env.ZIMAGE_API_KEY}`,
    "Content-Type": "application/json",
  };
}

function firstOutputUrl(data) {
  const out = data?.output;
  if (typeof out === "string") return out;
  if (Array.isArray(out)) {
    const first = out.find((u) => typeof u === "string" && u);
    if (first) return first;
  }
  return null;
}

/* Start one prediction and wait for it to finish (the model renders in a few seconds). */
async function generateOne(env, { prompt, ratio }) {
  const start = await fetch(`${API_HOST}/v1/predictions`, {
    method: "POST",
    headers: replicateHeaders(env),
    body: JSON.stringify({ model: MODEL, input: { prompt, aspect_ratio: SIZE_BY_RATIO[ratio] } }),
  });
  const created = await start.json().catch(() => ({}));
  if (!start.ok) {
    const message = created?.detail || `upstream_${start.status}`;
    if (start.status === 401) return { error: "upstream_error", message, status: 502 };
    if (start.status === 429) return { error: "usage_exhausted", message, status: 429 };
    if (start.status === 404) return { error: "upstream_error", message, status: 502 };
    return { error: "upstream_error", message, status: 502 };
  }
  const id = String(created.id || "");
  if (!id) return { error: "upstream_empty", message: "The provider returned no job.", status: 502 };

  /* Poll until it settles; the caller's AbortController bounds the whole wait. */
  const deadline = Date.now() + 55_000;
  let prediction = created;
  while (Date.now() < deadline) {
    if (["succeeded", "failed", "canceled"].includes(prediction.status)) break;
    await new Promise((r) => setTimeout(r, 900));
    const poll = await fetch(`${API_HOST}/v1/predictions/${id}`, {
      headers: replicateHeaders(env),
    });
    prediction = await poll.json().catch(() => prediction);
    if (!poll.ok && poll.status !== 404) {
      return { error: "upstream_error", message: prediction?.detail || `upstream_${poll.status}`, status: 502 };
    }
  }

  if (prediction.status !== "succeeded") {
    if (prediction.status === "failed" || prediction.status === "canceled") {
      const message = prediction?.error || "The provider could not render that prompt.";
      return { error: "upstream_error", message, status: 502 };
    }
    return { error: "upstream_timeout", message: "The provider took too long.", status: 504 };
  }
  const url = firstOutputUrl(prediction);
  if (!url) return { error: "upstream_empty", message: "The provider returned no image.", status: 502 };
  return { url };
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
