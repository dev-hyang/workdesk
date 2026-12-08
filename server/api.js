import { TABLES, JSON_COLS, LOCAL_ONLY_TABLES, SYNC_TABLES } from "./schema.js";
import { ROOT_TABLES, ALL_FEATURES, defaultWorkspaceId, nextWorkspaceSort, seedWorkspace, scopeSnapshot } from "./workspaces.js";

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

const ID_RE = /^[\w-]{1,64}$/;
// Ciphertext format produced by public/js/core/vault.js: v1.<iv>.<ciphertext> (base64)
const CIPHER_RE = /^v1\.[A-Za-z0-9+/=]{16}\.[A-Za-z0-9+/=]{16,}$/;
const HTTP_URL_RE = /^https?:\/\/\S+$/i;
// Columns that must hold an http(s) URL (required for quick_link.url, optional elsewhere).
const URL_COLS = { workspace: ["plan_url", "jira_base"], quick_link: ["url"], trace: ["repo_url", "doc_url"], integration_item: ["url"] };
const USAGE_TYPES = ["link", "party", "item"];
const STAMP_RE = /^\d{4}-\d\d-\d\d[ T]\d\d:\d\d:\d\d/;

function parseJsonCols(table, row) {
  const out = { ...row };
  for (const c of JSON_COLS[table] || []) out[c] = JSON.parse(out[c] || "[]");
  return out;
}

/** Everything the UI needs in one call: tiny dataset, searched client-side. */
function loadAll(db, ws = null) {
  const rows = (t) => db.prepare(`SELECT * FROM ${t} ORDER BY ${t === "workspace" ? "sort, " : ""}created_at, id`).all().map((r) => parseJsonCols(t, r));
  const meta = Object.fromEntries(db.prepare("SELECT key, value FROM meta").all().map((r) => [r.key, r.value]));
  const all = {
    workspace: rows("workspace"), party: rows("party"), contact: rows("contact"), environment: rows("environment"), credential: rows("credential"),
    link_group: rows("link_group"), quick_link: rows("quick_link"), trace: rows("trace"), enum_option: rows("enum_option"), tenant_map: rows("tenant_map"), integration: rows("integration"), integration_step: rows("integration_step"), integration_item: rows("integration_item"), vault_item: rows("vault_item"), usage: db.prepare("SELECT * FROM usage").all(), tombstone: db.prepare("SELECT tbl, id, deleted_at FROM tombstone").all(), meta,
  };
  if (!ws) return all;
  const id = all.workspace.some((w) => w.id === ws) ? ws : defaultWorkspaceId(db);   // unknown or "first" = the first employer
  return { ...scopeSnapshot(all, id), current: id };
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

/** stamps = { created_at, updated_at } keeps the given timestamps (sync); otherwise updated_at = now. */
function upsert(db, table, id, body, stamps = null) {
  const data = cleanBody(table, body);
  if (table === "workspace" && "features" in data) data.features = JSON.stringify(JSON.parse(data.features).filter((f) => ALL_FEATURES.includes(f)));
  const isNew = !db.prepare(`SELECT 1 FROM ${table} WHERE id = ?`).get(id);
  if (isNew && table === "workspace" && !("sort" in data)) data.sort = nextWorkspaceSort(db);   // a new employer goes last
  if (isNew && ROOT_TABLES.includes(table) && !data.workspace_id) data.workspace_id = defaultWorkspaceId(db);   // a new row without an employer lands in the first one
  const cols = Object.keys(data);
  const stampCols = stamps ? ["created_at", "updated_at"] : ["updated_at"];
  const names = ["id", ...cols, ...stampCols].join(", ");
  const marks = ["?", ...cols.map(() => "?"), ...(stamps ? ["?", "?"] : ["datetime('now')"])].join(", ");
  const sets = [...cols, "updated_at"].map((c) => `${c} = excluded.${c}`).join(", ");
  try {
    db.prepare(`INSERT INTO ${table} (${names}) VALUES (${marks}) ON CONFLICT(id) DO UPDATE SET ${sets}`)
      .run(id, ...cols.map((c) => data[c]), ...(stamps ? [stamps.created_at, stamps.updated_at] : []));
  } catch (e) {
    throw new HttpError(400, `Rejected by database: ${e.message}`);
  }
  db.prepare("DELETE FROM tombstone WHERE tbl = ? AND id = ?").run(table, id);
  if (isNew && table === "workspace" && !stamps) seedWorkspace(db, id);   // a workspace that arrives by sync already has its groups and names in the cloud
}

/** The four fixed stages can only be renamed; a tenant status can be deleted only when no mapping uses it (otherwise disable it). */
function guardEnumDelete(db, id) {
  const o = db.prepare("SELECT domain FROM enum_option WHERE id = ?").get(id);
  if (o?.domain === "stage") throw new HttpError(405, "The four fixed stages can be renamed, not deleted");
  if (db.prepare("SELECT COUNT(*) AS n FROM tenant_map WHERE stage_id = ?").get(id).n) throw new HttpError(409, "This status is in use by a tenant mapping: disable it instead");
}

/** A link group can be deleted only when nothing uses it (no links, no sub-groups); otherwise it can only be disabled. */
function guardGroupDelete(db, id) {
  const links = db.prepare("SELECT COUNT(*) AS n FROM quick_link WHERE group_id = ?").get(id).n;
  const subs = db.prepare("SELECT COUNT(*) AS n FROM link_group WHERE parent_id = ?").get(id).n;
  if (links || subs) throw new HttpError(409, "This group is in use (links or sub-groups): disable it instead");
}

function remove(db, table, id, deletedAt = null) {
  if (table === "enum_option") guardEnumDelete(db, id);
  if (table === "link_group") guardGroupDelete(db, id);
  const { changes } = db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(id);
  if (changes && !LOCAL_ONLY_TABLES.includes(table)) {
    db.prepare("INSERT INTO tombstone (tbl, id, deleted_at) VALUES (?, ?, COALESCE(?, datetime('now'))) ON CONFLICT(tbl, id) DO UPDATE SET deleted_at = excluded.deleted_at").run(table, id, deletedAt);
  }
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

/** Passphrase hint: plain text the owner wrote, at most 120 characters. Empty clears it. */
function putHint(db, body) {
  const v = typeof body?.value === "string" ? body.value.trim() : "";
  if (v.length > 120) throw new HttpError(400, "Hint is too long");
  if (!v) { db.prepare("DELETE FROM meta WHERE key = 'vault_hint'").run(); return; }
  db.prepare("INSERT INTO meta (key, value) VALUES ('vault_hint', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(v);
}

const META_WRITERS = { vault: putVault, plan_url: putUrlMeta("plan_url"), jira_base: putUrlMeta("jira_base"), vault_hint: putHint };

/** Sync endpoints: apply a row from the cloud keeping its timestamps / apply a cloud deletion. Never for local-only tables. */
function routeSync(db, method, action, table, id, body) {
  if (!SYNC_TABLES.includes(table) || !ID_RE.test(id || "")) throw new HttpError(404, "Not found");
  if (method === "PUT" && action === "row") {
    if (![body?.created_at, body?.updated_at].every((x) => typeof x === "string" && STAMP_RE.test(x))) throw new HttpError(400, "created_at and updated_at required");
    upsert(db, table, id, body, { created_at: body.created_at, updated_at: body.updated_at });
    return { ok: true };
  }
  if (method === "POST" && action === "delete") {
    if (typeof body?.deleted_at !== "string" || !STAMP_RE.test(body.deleted_at)) throw new HttpError(400, "deleted_at required");
    remove(db, table, id, body.deleted_at);
    return { ok: true };
  }
  throw new HttpError(405, "Method not allowed");
}

/** Pure router: (method, "/api/...", parsed JSON body) -> JSON-able result. */
export function route(db, method, path, body, query = {}) {
  const [, name, a, b, c] = path.split("/").filter(Boolean); // ["api", name, ...]
  if (name === "sync") return routeSync(db, method, a, b, c, body);
  if (method === "GET" && name === "all") return loadAll(db, query.ws || null);
  if (method === "PUT" && name === "meta" && META_WRITERS[a]) { META_WRITERS[a](db, body); return { ok: true }; }
  if (method === "POST" && name === "usage") { bumpUsage(db, a, b); return { ok: true }; }
  if (!TABLES[name] || !ID_RE.test(a || "")) throw new HttpError(404, "Not found");
  if (method === "PUT") { upsert(db, name, a, body); return { ok: true }; }
  if (method === "DELETE") { remove(db, name, a); return { ok: true }; }
  throw new HttpError(405, "Method not allowed");
}
