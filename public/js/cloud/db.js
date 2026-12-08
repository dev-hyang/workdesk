// All Supabase table access in one place (ws_ prefix). Takes a supabase-js client so tests can inject a fake.
import { SYNC_TABLES, DB_PREFIX } from "./tables.js";

const BATCH = 100;

const unwrap = ({ data, error }) => {
  if (error) throw new Error(error.message || String(error));
  return data;
};
const chunks = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, (i + 1) * n));

/** Tables below an employer: through party_id (clients / vendors) or integration_id; the rest carry workspace_id themselves. */
const ROOTS = ["party", "link_group", "quick_link", "enum_option"];
const BY_PARTY = ["contact", "environment", "credential", "trace", "tenant_map", "integration"];
const BY_INTEGRATION = ["integration_step", "integration_item"];
const byOrder = (a, b) => (a.sort ?? 0) - (b.sort ?? 0) || String(a.created_at).localeCompare(String(b.created_at)) || String(a.id).localeCompare(String(b.id));

/** Rows of one table that belong to employer `ws`. ix = { parties, integrations } rows (id, workspace_id / party_id), needed for the child tables. */
function cutToEmployer(table, rows, ws, ix) {
  if (ROOTS.includes(table)) return rows.filter((r) => r.workspace_id === ws);
  const partyIds = new Set(ix?.parties.filter((p) => p.workspace_id === ws).map((p) => p.id));
  if (BY_PARTY.includes(table)) return rows.filter((r) => partyIds.has(r.party_id));
  if (BY_INTEGRATION.includes(table)) { const iids = new Set(ix.integrations.filter((i) => partyIds.has(i.party_id)).map((i) => i.id)); return rows.filter((r) => iids.has(r.integration_id)); }
  return rows;
}

export function createCloudDb(sb) {
  const T = (name) => sb.from(DB_PREFIX + name);
  const all = async (name) => unwrap(await T(name).select("*")) || [];   // PostgREST returns up to 1000 rows: plenty for this dataset
  let index = null;   // ids of the clients and integrations of each employer, so child tables can be cut to one employer; dropped when either changes
  const scopeIndex = async () => (index ??= Promise.all([all("party"), all("integration")]).then(([parties, integrations]) => ({ parties, integrations })));
  const forget = (table) => { if (table === "party" || table === "integration") index = null; };

  return {
    /** Same shape as the local snapshot: { party: [], ..., tombstone: [], meta: { key: value } } */
    async fetchSnapshot() {
      const [rows, tombstone, meta] = await Promise.all([Promise.all(SYNC_TABLES.map(all)), all("tombstone"), all("meta")]);   // parallel: one round trip of waiting instead of 14
      const snap = Object.fromEntries(SYNC_TABLES.map((t, i) => [t, rows[i]]));
      return { ...snap, tombstone, meta: Object.fromEntries(meta.map((m) => [m.key, m.value])) };
    },
    /** Lazy loading for the web app: just the named tables, in parallel, cut to one employer. "meta" comes back as { key: value }, "vault_item" is empty (local-only).
     *  `wanted` = the employer the browser last used; the answer says which one it really is (`current`: the wanted one, else the first). Without any employer in the cloud nothing is cut. */
    async fetchTables(names, wanted = "") {
      const workspace = (await all("workspace")).sort(byOrder), current = (workspace.find((w) => w.id === wanted) || workspace[0])?.id || "";
      const out = { vault_item: [], workspace, current };
      const ix = current && names.some((n) => BY_PARTY.includes(n) || BY_INTEGRATION.includes(n)) ? await scopeIndex() : null;
      await Promise.all(names.map(async (n) => {
        if (n === "vault_item" || n === "workspace") return;
        const rows = await all(n);
        if (n === "meta") { out.meta = Object.fromEntries(rows.map((m) => [m.key, m.value])); return; }
        out[n] = current ? cutToEmployer(n, rows, current, ix) : rows;
      }));
      return out;
    },
    /** One request: write the row and get back what was stored (server-set updated_at etc.), so the page needs no re-read. */
    async saveRow(table, row) { const saved = unwrap(await T(table).upsert(row).select().single()); forget(table); return saved; },
    async upsertRows(table, rows) {
      for (const part of chunks(rows, BATCH)) unwrap(await T(table).upsert(part));
      index = null;
    },
    /** items: [{ id, deleted_at }]. Deletes the rows and leaves tombstones so other devices do not resurrect them. */
    async deleteRows(table, items) {
      for (const part of chunks(items, BATCH)) {
        const [del, tomb] = await Promise.all([T(table).delete().in("id", part.map((x) => x.id)), T("tombstone").upsert(part.map((x) => ({ tbl: table, id: x.id, deleted_at: x.deleted_at })))]);
        unwrap(del); unwrap(tomb);
      }
      forget(table);
    },
    async putMeta(key, value) { unwrap(await T("meta").upsert({ key, value })); },
    async deleteMeta(key) { unwrap(await T("meta").delete().eq("key", key)); },
    async loadUsage() { return all("usage"); },
    async bumpUsage(type, id) {
      const row = unwrap(await T("usage").select("count").eq("ref_type", type).eq("ref_id", id).maybeSingle());
      unwrap(await T("usage").upsert({ ref_type: type, ref_id: id, count: (row?.count || 0) + 1, last_at: new Date().toISOString() }));
    },
  };
}
