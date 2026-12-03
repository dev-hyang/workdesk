// All Supabase table access in one place (ws_ prefix). Takes a supabase-js client so tests can inject a fake.
import { SYNC_TABLES, DB_PREFIX } from "./tables.js";

const BATCH = 100;

const unwrap = ({ data, error }) => {
  if (error) throw new Error(error.message || String(error));
  return data;
};
const chunks = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, (i + 1) * n));

export function createCloudDb(sb) {
  const T = (name) => sb.from(DB_PREFIX + name);
  const all = async (name) => unwrap(await T(name).select("*")) || [];   // PostgREST returns up to 1000 rows: plenty for this dataset

  return {
    /** Same shape as the local snapshot: { party: [], ..., tombstone: [], meta: { key: value } } */
    async fetchSnapshot() {
      const [rows, tombstone, meta] = await Promise.all([Promise.all(SYNC_TABLES.map(all)), all("tombstone"), all("meta")]);   // parallel: one round trip of waiting instead of 14
      const snap = Object.fromEntries(SYNC_TABLES.map((t, i) => [t, rows[i]]));
      return { ...snap, tombstone, meta: Object.fromEntries(meta.map((m) => [m.key, m.value])) };
    },
    /** Lazy loading for the web app: just the named tables, in parallel. "meta" comes back as { key: value }, "vault_item" is empty (local-only). */
    async fetchTables(names) {
      const out = { vault_item: [] };
      await Promise.all(names.map(async (n) => {
        if (n === "vault_item") return;
        const rows = await all(n);
        out[n] = n === "meta" ? Object.fromEntries(rows.map((m) => [m.key, m.value])) : rows;
      }));
      return out;
    },
    /** One request: write the row and get back what was stored (server-set updated_at etc.), so the page needs no re-read. */
    async saveRow(table, row) { return unwrap(await T(table).upsert(row).select().single()); },
    async upsertRows(table, rows) {
      for (const part of chunks(rows, BATCH)) unwrap(await T(table).upsert(part));
    },
    /** items: [{ id, deleted_at }]. Deletes the rows and leaves tombstones so other devices do not resurrect them. */
    async deleteRows(table, items) {
      for (const part of chunks(items, BATCH)) {
        const [del, tomb] = await Promise.all([T(table).delete().in("id", part.map((x) => x.id)), T("tombstone").upsert(part.map((x) => ({ tbl: table, id: x.id, deleted_at: x.deleted_at })))]);
        unwrap(del); unwrap(tomb);
      }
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
