/* The contact page's form: a message, an address to reply to, a status line.

   The visitor's words go into the site's own database (contact_messages) and
   the reply says so; nothing is promised about an address that does not exist. */

import { json } from "./http.mjs";
import { createRecord } from "./store.mjs";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function contactRoute(body, env) {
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
    await createRecord(env, "contact_messages", { name: name || null, email, message });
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
