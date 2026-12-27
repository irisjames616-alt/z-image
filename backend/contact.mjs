/* The contact page's form: a message, an address to reply to, a status line.

   The visitor's words go into the site's own database (shipsite_contact_messages)
   and the reply says so; nothing is promised about an address that does not exist. */

import { json } from "./http.mjs";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TABLE = "shipsite_contact_messages";

/* The table is created before the first insert, so a message never fails just
   because the table is not there yet (same self-healing pattern as
   lib/shipsite-relay.mjs's ensureTable). */
const readyDb = new WeakMap();
async function ensureTable(db) {
  let pending = readyDb.get(db);
  if (!pending) {
    pending = db
      .prepare(
        "CREATE TABLE IF NOT EXISTS shipsite_contact_messages (id TEXT PRIMARY KEY, path TEXT, payload TEXT, created_at TEXT)",
      )
      .run()
      .catch((error) => {
        readyDb.delete(db);
        throw error;
      });
    readyDb.set(db, pending);
  }
  return pending;
}

/* Eight random bytes as 16 lowercase hex characters: "msg_" + 16 hex. */
function randomHex(bytes) {
  const data = new Uint8Array(bytes);
  crypto.getRandomValues(data);
  let out = "";
  for (const byte of data) out += byte.toString(16).padStart(2, "0");
  return out;
}

function messagePath(body, request) {
  if (typeof body?.path === "string" && body.path.startsWith("/")) return body.path;
  const referer = request?.headers?.get?.("referer") ?? request?.headers?.get?.("Referer");
  if (typeof referer === "string" && referer) {
    try {
      return new URL(referer).pathname;
    } catch {
      /* fall through to the default */
    }
  }
  return "/contact/";
}

export async function contactRoute(body, env, request) {
  const name = typeof body?.name === "string" ? body.name.trim().slice(0, 120) : "";
  const email = typeof body?.email === "string" ? body.email.trim().slice(0, 200) : "";
  const message = typeof body?.message === "string" ? body.message.trim() : "";

  if (!message) {
    return json({ ok: false, error: "message_required", message: "Write a message first." }, 400);
  }
  if (message.length > 8000) {
    return json({ ok: false, error: "message_too_long", message: "That message is too long — trim it under 8,000 characters." }, 400);
  }
  if (email && !EMAIL.test(email)) {
    return json({ ok: false, error: "email_invalid", message: "That reply address does not look right." }, 400);
  }
  if (!email) {
    return json({ ok: false, error: "email_required", message: "Add an address to reply to." }, 400);
  }

  try {
    const db = env.DB;
    await ensureTable(db);
    const id = "msg_" + randomHex(8);
    const path = messagePath(body, request);
    await db
      .prepare("INSERT INTO shipsite_contact_messages (id, path, payload, created_at) VALUES (?, ?, ?, ?)")
      .bind(id, path, JSON.stringify({ name: name || null, email, message }), new Date().toISOString())
      .run();
  } catch (error) {
    /* A database that is not there yet must not swallow the visitor's words
       with a green tick: say plainly that it did not land. */
    console.error("contact save failed", error && error.message);
    return json(
      { ok: false, error: "not_saved", message: "Your message did not reach us — the mail store is unavailable right now. Try again shortly." },
      503,
    );
  }

  return json({ ok: true, stored: true });
}
