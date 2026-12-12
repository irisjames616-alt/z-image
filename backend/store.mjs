/* The site's own database, reached through D1.

   Every table the site reads or writes is declared here and created by the migrations in
   migrations/, so a page and its Worker agree on the shape. A request that arrives before the
   migrations are applied fails loudly rather than silently dropping a visitor's message. */

const TABLES = {
  users: "users",
  usage: "usage",
  purchases: "purchases",
  contact_messages: "contact_messages",
  events: "events",
  products: "products",
  oauth_states: "oauth_states",
};

function table(name) {
  const t = TABLES[name];
  if (!t) throw new Error(`unknown_table:${name}`);
  return t;
}

export function db(env) {
  if (!env.DB) throw new Error("db_not_bound");
  return env.DB;
}

export async function findRecordByColumn(env, tableId, column, value) {
  const stmt = db(env).prepare(`SELECT * FROM ${table(tableId)} WHERE ${column} = ? LIMIT 1`).bind(value);
  const row = await stmt.first();
  return row || null;
}

export async function createRecord(env, tableId, values) {
  const keys = Object.keys(values);
  if (!keys.length) throw new Error("create_without_values");
  const sql = `INSERT INTO ${table(tableId)} (${keys.join(", ")}) VALUES (${keys.map(() => "?").join(", ")})`;
  return db(env).prepare(sql).bind(...keys.map((k) => values[k])).run();
}

export async function updateRecord(env, tableId, where, values) {
  const whereKeys = Object.keys(where);
  const setKeys = Object.keys(values);
  if (!setKeys.length) return null;
  const sql = `UPDATE ${table(tableId)} SET ${setKeys.map((k) => `${k} = ?`).join(", ")} WHERE ${whereKeys.map((k) => `${k} = ?`).join(" AND ")}`;
  return db(env).prepare(sql).bind(...setKeys.map((k) => values[k]), ...whereKeys.map((k) => where[k])).run();
}

export async function insertEvent(env, type, payload) {
  return createRecord(env, "events", {
    type,
    email: payload.email || null,
    payload: JSON.stringify(payload),
  }).catch(() => null);
}
