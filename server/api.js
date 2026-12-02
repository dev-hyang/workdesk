import { TABLES, JSON_COLS } from "./schema.js";

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

const ID_RE = /^[\w-]{1,64}$/;
// Ciphertext format produced by public/js/core/vault.js: v1.<iv>.<ciphertext> (base64)
const CIPHER_RE = /^v1\.[A-Za-z0-9+/=]{16}\.[A-Za-z0-9+/=]{16,}$/;
const HTTP_URL_RE = /^https?:\/\/\S+$/i;
// Columns that must hold an http(s) URL (required for quick_link.url, optional elsewhere).
const URL_COLS = { quick_link: ["url"], trace: ["repo_url", "doc_url"] };
const USAGE_TYPES = ["link", "party", "item"];

function parseJsonCols(table, row) {
  const out = { ...row };
  for (const c of JSON_COLS[table] || []) out[c] = JSON.parse(out[c] || "[]");
  return out;
}

/** Everything the UI needs in one call: tiny dataset, searched client-side. */
function loadAll(db) {
  const rows = (t) => db.prepare(`SELECT * FROM ${t} ORDER BY created_at, id`).all().map((r) => parseJsonCols(t, r));
  const meta = Object.fromEntries(db.prepare("SELECT key, value FROM meta").all().map((r) => [r.key, r.value]));
  return {
    party: rows("party"), contact: rows("contact"), environment: rows("environment"), credential: rows("credential"),
    quick_link: rows("quick_link"), trace: rows("trace"), vault_item: rows("vault_item"), usage: db.prepare("SELECT * FROM usage").all(), meta,
  };
}

/** Keep only whitelisted columns with scalar values; refuse anything that looks like a plaintext secret. */
function cleanBody(table, body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new HttpError(400, "JSON object expected");
  const out = {};
  for (const col of TABLES[table]) {
    if (!(col in body)) continue;
    let v = body[col];
    if ((JSON_COLS[table] || []).includes(col)) v = JSON.stringify(Array.isArray(v) ? v.filter((x) => typeof x === "string") : []);
    else if (v !== null && typeof v !== "string" && typeof v !== "number") throw new HttpError(400, `Invalid value for ${col}`);
    if (col === "secret_enc" && v !== null && !CIPHER_RE.test(v)) throw new HttpError(400, "secret_enc must be client-side ciphertext");
    if ((URL_COLS[table] || []).includes(col) && !(v == null && table !== "quick_link") && !HTTP_URL_RE.test(v ?? "")) throw new HttpError(400, `${col} must start with http:// or https://`);
    out[col] = v;
  }
  return out;
}

function upsert(db, table, id, body) {
  const data = cleanBody(table, body);
  const cols = Object.keys(data);
  const names = ["id", ...cols, "updated_at"].join(", ");
  const marks = ["?", ...cols.map(() => "?"), "datetime('now')"].join(", ");
  const sets = [...cols, "updated_at"].map((c) => `${c} = excluded.${c}`).join(", ");
  try {
    db.prepare(`INSERT INTO ${table} (${names}) VALUES (${marks}) ON CONFLICT(id) DO UPDATE SET ${sets}`).run(id, ...cols.map((c) => data[c]));
  } catch (e) {
    throw new HttpError(400, `Rejected by database: ${e.message}`);
  }
}

function remove(db, table, id) {
  db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(id);
  const type = { party: "party", quick_link: "link", vault_item: "item" }[table];
  if (type) db.prepare("DELETE FROM usage WHERE ref_type = ? AND ref_id = ?").run(type, id);
}

function bumpUsage(db, type, id) {
  if (!USAGE_TYPES.includes(type) || !ID_RE.test(id || "")) throw new HttpError(404, "Not found");
  db.prepare(`INSERT INTO usage (ref_type, ref_id, count, last_at) VALUES (?, ?, 1, strftime('%Y-%m-%dT%H:%M:%SZ','now'))
    ON CONFLICT(ref_type, ref_id) DO UPDATE SET count = count + 1, last_at = excluded.last_at`).run(type, id);
}

function putVault(db, body) {
  let m;
  try { m = JSON.parse(body?.value); } catch { throw new HttpError(400, "Invalid vault meta"); }
  if (!m || m.v !== 1 || typeof m.salt !== "string" || !CIPHER_RE.test(m.check || "")) throw new HttpError(400, "Invalid vault meta");
  db.prepare("INSERT INTO meta (key, value) VALUES ('vault', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(body.value);
}

/** Single-URL settings: the report link on the Today page, and the Jira base ("https://…/browse/"). Empty value clears. */
const putUrlMeta = (key) => (db, body) => {
  const v = typeof body?.value === "string" ? body.value.trim() : "";
  if (!v) { db.prepare("DELETE FROM meta WHERE key = ?").run(key); return; }
  if (!HTTP_URL_RE.test(v)) throw new HttpError(400, "url must start with http:// or https://");
  db.prepare("INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(key, v);
};

const META_WRITERS = { vault: putVault, plan_url: putUrlMeta("plan_url"), jira_base: putUrlMeta("jira_base") };

/** Pure router: (method, "/api/...", parsed JSON body) -> JSON-able result. */
export function route(db, method, path, body) {
  const [, name, a, b] = path.split("/").filter(Boolean); // ["api", name, ...]
  if (method === "GET" && name === "all") return loadAll(db);
  if (method === "PUT" && name === "meta" && META_WRITERS[a]) { META_WRITERS[a](db, body); return { ok: true }; }
  if (method === "POST" && name === "usage") { bumpUsage(db, a, b); return { ok: true }; }
  if (!TABLES[name] || !ID_RE.test(a || "")) throw new HttpError(404, "Not found");
  if (method === "PUT") { upsert(db, name, a, body); return { ok: true }; }
  if (method === "DELETE") { remove(db, name, a); return { ok: true }; }
  throw new HttpError(405, "Method not allowed");
}
