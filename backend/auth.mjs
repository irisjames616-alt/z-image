/* Google sign-in.

   The routes the contract names: the config the header reads to decide whether to draw a sign-in
   link, the start that sends the browser to Google, the callback that turns the code into a
   session, the account the header shows, and the logout.

   Everything here is wired and turns on by itself the moment the owner adds GOOGLE_CLIENT_ID and
   GOOGLE_CLIENT_SECRET to the Worker: until then the config says sign-in is not ready, the header
   draws nothing, and no visitor meets a broken button. */

import { json, redirect } from "./http.mjs";
import { createRecord, findRecordByColumn, updateRecord } from "./store.mjs";
import { entitlementsFor } from "./entitlements.mjs";

const GOOGLE_AUTH = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN = "https://oauth2.googleapis.com/token";
/* The userinfo call goes to the host this plan approved: accounts.google.com
   (see the backend contract's external_hosts). */
const GOOGLE_USER = "https://accounts.google.com/oauth2/v2/userinfo";
const COOKIE = "zimage_session";

function randomId(bytes = 16) {
  const buf = new Uint8Array(bytes);
  crypto.getRandomValues(buf);
  return [...buf].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function signConfig(env) {
  const ready = Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
  return json({ ready, provider: ready ? "google" : null });
}

export async function authStart(request, env) {
  if (!env.GOOGLE_CLIENT_ID) return json({ error: "not_connected" }, 503);
  const url = new URL(request.url);
  const state = randomId();
  await createRecord(env, "oauth_states", { state, created_at: new Date().toISOString() }).catch(() => {});
  const params = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: `${url.origin}/api/auth/google/callback`,
    response_type: "code",
    scope: "openid email profile",
    state,
    prompt: "select_account",
  });
  return redirect(`${GOOGLE_AUTH}?${params.toString()}`);
}

export async function authCallback(request, env) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  if (!code || !state) return redirect("/?signin=failed", 302);
  const known = await findRecordByColumn(env, "oauth_states", "state", state).catch(() => null);
  if (!known) return redirect("/?signin=failed", 302);

  const tokenRes = await fetch(GOOGLE_TOKEN, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: `${url.origin}/api/auth/google/callback`,
      grant_type: "authorization_code",
    }),
  });
  const token = await tokenRes.json().catch(() => ({}));
  if (!tokenRes.ok || !token.access_token) return redirect("/?signin=failed", 302);

  const userRes = await fetch(`${GOOGLE_USER}?access_token=${encodeURIComponent(token.access_token)}`);
  const profile = await userRes.json().catch(() => ({}));
  if (!profile.email) return redirect("/?signin=failed", 302);

  const email = String(profile.email).toLowerCase();
  let user = await findRecordByColumn(env, "users", "email", email).catch(() => null);
  if (!user) {
    await createRecord(env, "users", {
      email,
      google_sub: profile.id || null,
      display_name: profile.name || null,
      avatar_url: profile.picture || null,
      tier_id: "free",
      entitlements: JSON.stringify(entitlementsFor("free")),
      created_at: new Date().toISOString(),
    }).catch(() => {});
    user = await findRecordByColumn(env, "users", "email", email).catch(() => null);
  }

  const session = randomId(24);
  const maxAge = 60 * 60 * 24 * 30;
  await updateRecord(env, "users", { email }, { session_token: session, session_expires_at: new Date(Date.now() + maxAge * 1000).toISOString() }).catch(() => {});

  return redirect("/", 302, {
    "set-cookie": `${COOKIE}=${session}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`,
  });
}

export async function authMe(request, env) {
  const cookie = request.headers.get("cookie") || "";
  const match = cookie.match(new RegExp(`${COOKIE}=([^;]+)`));
  if (!match) return json({ authenticated: false });
  const user = await findRecordByColumn(env, "users", "session_token", match[1]).catch(() => null);
  if (!user || (user.session_expires_at && new Date(user.session_expires_at).getTime() < Date.now())) {
    return json({ authenticated: false });
  }
  const ent = user.tier_id ? entitlementsFor(user.tier_id) : entitlementsFor("free");
  return json({
    authenticated: true,
    email: user.email,
    name: user.display_name || null,
    tierId: ent.tierId,
    tierName: ent.name,
    monthlyImages: ent.monthlyImages,
  });
}

export async function authLogout(request, env) {
  const cookie = request.headers.get("cookie") || "";
  const match = cookie.match(new RegExp(`${COOKIE}=([^;]+)`));
  if (match) {
    await updateRecord(env, "users", { session_token: match[1] }, { session_token: null, session_expires_at: null }).catch(() => {});
  }
  return json({ ok: true }, 200, {
    "set-cookie": `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`,
  });
}
