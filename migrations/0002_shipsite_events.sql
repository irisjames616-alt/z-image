-- The site's event record (owner-accounts.md "Events"): the same events the analytics
-- platforms receive, kept in the site's own D1 so Studio can read them.
--   id "evt_" + 16 hex, name, path, props, occurred_at.
-- Applied with:
--   npx wrangler d1 migrations apply z-image --env preview --remote
--   npx wrangler d1 migrations apply z-image --env production --remote

CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT NOT NULL,
  props TEXT NOT NULL DEFAULT '{}',
  occurred_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_shipsite_events_name ON shipsite_events(name);
CREATE INDEX IF NOT EXISTS idx_shipsite_events_occurred_at ON shipsite_events(occurred_at);
