/* The contact form's destination: the site's own Worker, its own table.

   The visitor writes to a person, so the message is stored where the person running the site can
   read it, and the status line under the form says plainly whether it was stored. */

import { json } from "./http.mjs";
import { createRecord } from "./store.mjs";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function handleContact(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: "invalid_request" }, 400);
  }
  const email = String(body.email || "").trim();
  const message = String(body.message || "").trim();
  const name = String(body.name || "").trim().slice(0, 120);

  if (!message) return json({ ok: false, error: "message_required" }, 400);
  if (message.length > 5000) return json({ ok: false, error: "message_too_long" }, 400);
  if (email && !EMAIL_RE.test(email)) return json({ ok: false, error: "email_invalid" }, 400);

  try {
    await createRecord(env, "contact_messages", {
      name: name || null,
      email: email || null,
      message,
      created_at: new Date().toISOString(),
    });
  } catch (err) {
    return json({ ok: false, error: "store_failed", detail: String(err.message || err) }, 500);
  }

  return json({ ok: true, stored: true });
}
