/* The image generation route.

   The engine is a model behind an API key the owner adds in Studio (ZIMAGE_API_KEY on the Worker).
   The plan's backend contract names the host this site's provider runs on, so the Worker calls
   that host and nothing else: no free or keyless service stands in for it. When the key is not
   there yet the route answers 503 api_key_missing and the tool shows its not-connected state —
   the feature stays wired to turn on by itself the moment the key arrives. */

import { json } from "./http.mjs";
import { consumeQuota, quotaFor } from "./quota.mjs";

/* DashScope (Alibaba Cloud Model Studio) text-to-image, the host the plan's
   backend contract names. Z-Image's own route is a synchronous multimodal
   call: POST /api/v1/services/aigc/multimodal-generation/generation returns
   output.choices[0].message.content[0].image directly, kept 24 hours.
   See https://help.aliyun.com/zh/model-studio/z-image-api-reference */
const API_HOST = "https://dashscope.aliyuncs.com/api/v1";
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

/* The model's own input: its prompt and the size of the box it draws in. */
function generationInput(prompt, ratio) {
  return {
    input: {
      prompt,
      size: SIZE_BY_RATIO[ratio],
    },
  };
}

/* An image the prediction returned, in the order the model hands it over. */
function imageFromOutput(output) {
  if (typeof output === "string") return output;
  if (Array.isArray(output)) return output.find((item) => typeof item === "string") || null;
  if (output && typeof output === "object") {
    if (typeof output.image === "string") return output.image;
    if (Array.isArray(output.images)) return imageFromOutput(output.images);
  }
  return null;
}

async function startPrediction(env, { prompt, ratio }) {
  const res = await fetch(`${API_HOST}/v1/predictions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.ZIMAGE_API_KEY}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ model: MODEL, input: predictionInput(prompt, ratio) }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = data.detail || data.error || `upstream_${res.status}`;
    if (res.status === 429) return { error: "usage_exhausted", message, status: 429 };
    if (res.status === 401 || res.status === 403) {
      return { error: "api_key_missing", message: "This tool is not connected yet.", status: 503 };
    }
    return { error: "upstream_error", message, status: 502 };
  }
  const predictionId = data.id ? String(data.id) : null;
  if (!predictionId) return { error: "upstream_empty", message: "The provider returned no job.", status: 502 };
  if (data.status === "succeeded") {
    const url = imageFromOutput(data.output);
    if (!url) return { error: "upstream_empty", message: "The provider returned no image.", status: 502 };
    return { predictionId, url };
  }
  if (data.status === "failed" || data.status === "canceled") {
    const message = data.error || "The provider could not generate that image.";
    return { error: "provider_failed", message, status: 502 };
  }
  return { predictionId };
}

/* Poll the prediction until it finishes, so the visitor's single request comes back with the image. */
async function awaitPrediction(env, predictionId, { prompt, ratio }) {
  const deadline = Date.now() + 60_000;
  let last = null;
  while (Date.now() < deadline) {
    const res = await fetch(`${API_HOST}/v1/predictions/${encodeURIComponent(predictionId)}`, {
      headers: { Authorization: `Bearer ${env.ZIMAGE_API_KEY}` },
    });
    last = await res.json().catch(() => ({}));
    if (!res.ok) {
      const message = last.detail || last.error || `upstream_${res.status}`;
      if (res.status === 401 || res.status === 403) {
        return { error: "api_key_missing", message: "This tool is not connected yet.", status: 503 };
      }
      if (res.status === 429) return { error: "usage_exhausted", message, status: 429 };
      return { error: "upstream_error", message, status: 502 };
    }
    if (last.status === "succeeded") {
      const url = imageFromOutput(last.output);
      if (!url) return { error: "upstream_empty", message: "The provider returned no image.", status: 502 };
      return { url };
    }
    if (last.status === "failed" || last.status === "canceled") {
      return { error: "provider_failed", message: last.error || "The provider could not generate that image.", status: 502 };
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  /* The prediction is still running: remember it so the tool's own poll loop can watch it. */
  remember(predictionId, { status: "polling", prompt, ratio });
  return { polling: predictionId, upstream: last };
}

async function generateOne(env, { prompt, ratio }) {
  const started = await startPrediction(env, { prompt, ratio });
  if (started.error) return started;
  if (started.url) return { url: started.url };
  return await awaitPrediction(env, started.predictionId, { prompt, ratio });
}

export async function handleGenerate(request, env) {
  const url = new URL(request.url);

  /* The tool polls a job it started: GET /api/generate?id=… */
  if (request.method === "GET") {
    const id = url.searchParams.get("id") || "";
    let found = id ? job(id) : null;
    if (!found) return json({ error: "not_found", message: "No such job." }, 404);
    if (found.status === "polling" && env.ZIMAGE_API_KEY) {
      /* The prediction outlived the request that started it: read it now. */
      const polled = await awaitPrediction(env, found.id, {
        prompt: found.prompt || "",
        ratio: found.ratio || "square",
      });
      if (polled.url) {
        found = remember(found.id, { status: "done", url: polled.url });
      } else if (polled.error) {
        found = remember(found.id, { status: "error", error: polled.error, message: polled.message });
      } else {
        found = remember(found.id, { status: "queued" });
      }
    }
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

  try {
    const result = await generateOne(env, { prompt, ratio });
    if (result.polling) {
      /* The prediction is still running: the tool polls GET ?id=… and picks up the image. */
      remember(id, { status: "polling", upstream: result.upstream?.id || null });
      return json({ id, status: "processing" });
    }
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
    remember(id, { status: "error", error: "upstream_unreachable", message: String(error?.message || error) });
    return err("upstream_unreachable", String(error?.message || error), 502);
  }
}
