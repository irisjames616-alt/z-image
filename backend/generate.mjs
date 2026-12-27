/* The image generation route.

   The engine is a model behind an API key the owner adds in Studio (LLM_API_KEY on the Worker).
   The plan's backend contract names the host this site's provider runs on, so the Worker calls
   that host and nothing else: no free or keyless service stands in for it. When the key is not
   there yet the route answers 503 api_key_missing and the tool shows its not-connected state —
   the feature stays wired to turn on by itself the moment the key arrives. */

import { json } from "./http.mjs";
import { consumeQuota, quotaFor } from "./quota.mjs";

/* The plan's backend contract names dashscope.aliyuncs.com as this site's host, and the owner
   can point its LLM_API_BASE_URL at another compatible service. Z-Image Turbo is served over
   DashScope's own text2image API (POST …/images/jobs, then the task query), not over the
   OpenAI-compatible chat surface — the contract's endpoint shape. */
const DEFAULT_HOST = "https://dashscope.aliyuncs.com";
const MODEL = "z-image-turbo";
const SIZE_BY_RATIO = { square: "1024x1024", portrait: "1024x1536", landscape: "1536x1024" };
const RATIOS = new Set(Object.keys(SIZE_BY_RATIO));

/* The same sizes a visitor can pick in the tool, by the shape of the box. */
const SIZE_BY_SHAPE = { "1024x1024": "square", "1024x1792": "portrait", "1792x1024": "landscape" };

function apiHost(env) {
  const configured = env && env.LLM_API_BASE_URL ? String(env.LLM_API_BASE_URL).trim() : "";
  return configured.replace(/\/+$/, "") || DEFAULT_HOST;
}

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

/* The provider's own input: the prompt, the model, and the shape of the box. */
function generationInput(prompt, ratio) {
  const [width, height] = SIZE_BY_RATIO[ratio].split("x");
  return {
    model: MODEL,
    input: {
      prompt,
      size: `${width}x${height}`,
      n: 1,
    },
  };
}

/* An image the task handed back: a URL or a base64 data URL. */
function imageFromUrl(url) {
  if (typeof url !== "string" || !url) return null;
  return url;
}

/* POST the task, then follow its status until an image comes back. One round trip when the
   provider answers straight away; otherwise the job is remembered for the tool's own poll. */
async function generateTask(env, { prompt, ratio }) {
  const host = apiHost(env);
  const res = await fetch(`${host}/api/v1/services/aigc/text2image/image-synthesis`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.LLM_API_KEY}`,
      "content-type": "application/json",
      "X-DashScope-Async": "enable",
    },
    body: JSON.stringify(generationInput(prompt, ratio)),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = data?.error?.message || data?.message || data?.error || `upstream_${res.status}`;
    if (res.status === 429) return { error: "usage_exhausted", message, status: 429 };
    if (res.status === 401 || res.status === 403) {
      return { error: "api_key_missing", message: "This tool is not connected yet.", status: 503 };
    }
    return { error: "upstream_error", message, status: 502 };
  }
  const taskId =
    data?.output?.task_id ||
    (typeof data?.output === "string" ? data.output : null) ||
    data?.task_id ||
    null;
  if (!taskId) return { error: "upstream_empty", message: "The provider returned no job.", status: 502 };
  return await awaitTask(env, taskId, { prompt, ratio });
}

/* Poll the task until it finishes, so the visitor's single request comes back with the image. */
async function awaitTask(env, taskId, { prompt, ratio }) {
  const host = apiHost(env);
  const deadline = Date.now() + 60_000;
  let last = null;
  while (Date.now() < deadline) {
    const res = await fetch(
      `${host}/api/v1/tasks/${encodeURIComponent(taskId)}?${new URLSearchParams({ input: JSON.stringify({ prompt, ratio }) })}`,
      { headers: { Authorization: `Bearer ${env.LLM_API_KEY}` } },
    );
    last = await res.json().catch(() => ({}));
    if (!res.ok) {
      const message = last?.error?.message || last?.message || last?.error || `upstream_${res.status}`;
      if (res.status === 401 || res.status === 403) {
        return { error: "api_key_missing", message: "This tool is not connected yet.", status: 503 };
      }
      if (res.status === 429) return { error: "usage_exhausted", message, status: 429 };
      return { error: "upstream_error", message, status: 502 };
    }
    const status = String(last?.output?.task_status || last?.status || "").toLowerCase();
    if (status === "SUCCEEDED".toLowerCase() || status === "succeeded" || status === "success") {
      const output = last?.output || {};
      const url =
        imageFromUrl(output.image_url) ||
        (Array.isArray(output.results) && imageFromUrl(output.results[0])) ||
        (Array.isArray(output.image_urls) && imageFromUrl(output.image_urls[0])) ||
        imageFromUrl(output.url);
      if (!url) return { error: "upstream_empty", message: "The provider returned no image.", status: 502 };
      return { url };
    }
    if (status === "failed" || status === "canceled" || status === "cancelled") {
      const message =
        last?.output?.task_status_message || last?.error?.message || "The provider could not generate that image.";
      return { error: "provider_failed", message, status: 502 };
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  /* The task is still running: remember it so the tool's own poll loop can watch it. */
  remember(taskId, { status: "polling", prompt, ratio });
  return { polling: taskId, upstream: last };
}

async function generateOne(env, { prompt, ratio }) {
  return await generateTask(env, { prompt, ratio });
}

export async function handleGenerate(request, env) {
  const url = new URL(request.url);

  /* The tool polls a job it started: GET /api/generate?id=… */
  if (request.method === "GET") {
    const id = url.searchParams.get("id") || "";
    if (!env.LLM_API_KEY) {
      return err("api_key_missing", "This tool is not connected yet.", 503);
    }
    let found = id ? job(id) : null;
    if (!found) return json({ error: "not_found", message: "No such job." }, 404);
    if (found.status === "polling" && env.LLM_API_KEY) {
      /* The task outlived the request that started it: read it now. */
      const polled = await awaitTask(env, found.id, {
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

  if (!env.LLM_API_KEY) {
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
      /* The task is still running: the tool polls GET ?id=… and picks up the image. */
      remember(id, { status: "polling", upstream: result.polling });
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
