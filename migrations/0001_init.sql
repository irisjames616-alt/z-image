-- Z Image's own tables. Applied with:
--   npx wrangler d1 migrations apply z-image --env preview --remote
--   npx wrangler d1 migrations apply z-image --env production --remote

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  google_sub TEXT,
  display_name TEXT,
  avatar_url TEXT,
  session_token TEXT,
  session_expires_at TEXT,
  stripe_subscription_id TEXT,
  tier_id TEXT NOT NULL DEFAULT 'free',
  entitlements TEXT,
  plan_period_end TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_users_session ON users(session_token);

CREATE TABLE IF NOT EXISTS usage (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL,
  month TEXT NOT NULL,
  images INTEGER NOT NULL DEFAULT 0,
  UNIQUE(email, month)
);

CREATE TABLE IF NOT EXISTS purchases (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  email TEXT,
  tier_id TEXT NOT NULL,
  amount_usd TEXT NOT NULL,
  provider TEXT,
  provider_reference TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_purchases_ref ON purchases(provider_reference);

CREATE TABLE IF NOT EXISTS contact_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT,
  email TEXT,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL,
  email TEXT,
  payload TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tier_id TEXT NOT NULL UNIQUE,
  provider TEXT,
  product_id TEXT,
  price_id TEXT,
  amount_usd TEXT,
  period TEXT,
  mode TEXT
);

CREATE TABLE IF NOT EXISTS oauth_states (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  state TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
