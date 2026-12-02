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
      const snap = {};
      for (const t of SYNC_TABLES) snap[t] = await all(t);
      snap.tombstone = await all("tombstone");
      snap.meta = Object.fromEntries((await all("meta")).map((m) => [m.key, m.value]));
      return snap;
    },
    async upsertRows(table, rows) {
      for (const part of chunks(rows, BATCH)) unwrap(await T(table).upsert(part));
    },
    /** items: [{ id, deleted_at }]. Deletes the rows and leaves tombstones so other devices do not resurrect them. */
    async deleteRows(table, items) {
      for (const part of chunks(items, BATCH)) {
        unwrap(await T(table).delete().in("id", part.map((x) => x.id)));
        unwrap(await T("tombstone").upsert(part.map((x) => ({ tbl: table, id: x.id, deleted_at: x.deleted_at }))));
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
