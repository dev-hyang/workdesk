// Pure two-way sync planner (no I/O, fully unit-tested). Snapshot shape on both sides:
//   { party: [...], contact: [...], ..., tombstone: [{ tbl, id, deleted_at }], meta: { vault, plan_url, jira_base } }
// Rules: per row the newest updated_at wins (compared to the second); a row missing on one side is copied there
// unless a deletion record (tombstone) on that side is at least as new as the row; the vault settings are write-once.
import { SYNC_TABLES, SYNC_META_KEYS } from "./tables.js";

const LOCAL_STAMP = /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/;
/** SQLite stamps ("YYYY-MM-DD HH:MM:SS", UTC) -> ISO so Date.parse reads them as UTC. */
export const norm = (s) => { const x = String(s ?? ""); return LOCAL_STAMP.test(x) ? `${x.replace(" ", "T")}Z` : x; };
const sec = (s) => { const t = Date.parse(norm(s)); return Number.isNaN(t) ? 0 : Math.floor(t / 1000); };
export const toIso = (s) => new Date(Date.parse(norm(s))).toISOString();
export const toLocalStamp = (s) => toIso(s).slice(0, 19).replace("T", " ");

const byId = (rows) => new Map((rows || []).map((r) => [r.id, r]));
const tombs = (list, tbl) => new Map((list || []).filter((x) => x.tbl === tbl).map((x) => [x.id, x]));

/** One table. `skip(row)` drops operations on rows whose parent is being deleted (the cascade already removes them). */
export function planTable(local, cloud, tombLocal, tombCloud, skip = () => false) {
  const L = byId(local), C = byId(cloud);
  const plan = { upCloud: [], upLocal: [], delCloud: [], delLocal: [] };
  for (const id of new Set([...L.keys(), ...C.keys()])) {
    const l = L.get(id), c = C.get(id);
    if (l && c) {
      if (skip(l) && skip(c)) continue;
      const d = sec(l.updated_at) - sec(c.updated_at);
      if (d > 0) plan.upCloud.push(l); else if (d < 0) plan.upLocal.push(c);
    } else if (l) {
      const t = tombCloud.get(id);
      if (t && sec(t.deleted_at) >= sec(l.updated_at)) plan.delLocal.push({ id, deleted_at: t.deleted_at, row: l });
      else if (!skip(l)) plan.upCloud.push(l);
    } else {
      const t = tombLocal.get(id);
      if (t && sec(t.deleted_at) >= sec(c.updated_at)) plan.delCloud.push({ id, deleted_at: t.deleted_at, row: c });
      else if (!skip(c)) plan.upLocal.push(c);
    }
  }
  return plan;
}

/** Settings: copy to the side that lacks them; a differing vault is an error (two vaults cannot be merged); other settings: this device wins. */
export function planMeta(local = {}, cloud = {}) {
  const toCloud = [], toLocal = [];
  for (const key of SYNC_META_KEYS) {
    const l = local[key], c = cloud[key];
    if (l != null && c != null && l !== c) {
      if (key === "vault") return { error: "vault-mismatch", toCloud: [], toLocal: [] };
      toCloud.push({ key, value: l });
    } else if (l != null && c == null) toCloud.push({ key, value: l });
    else if (c != null && l == null) toLocal.push({ key, value: c });
  }
  return { error: null, toCloud, toLocal };
}

export function planAll(local, cloud) {
  const meta = planMeta(local.meta, cloud.meta);
  if (meta.error) return { error: meta.error, tables: {}, meta };
  const tables = {};
  let gone = new Set();   // party ids deleted on either side: their children are removed by cascade, so skip them
  for (const t of SYNC_TABLES) {
    const skip = t === "party" ? () => false : (row) => gone.has(row.party_id);
    tables[t] = planTable(local[t], cloud[t], tombs(local.tombstone, t), tombs(cloud.tombstone, t), skip);
    if (t === "party") gone = new Set([...tables[t].delLocal, ...tables[t].delCloud].map((x) => x.id));
  }
  return { error: null, tables, meta };
}

export function summarize(plan) {
  const n = (k) => Object.values(plan.tables).reduce((s, p) => s + p[k].length, 0) + (k === "upCloud" ? plan.meta.toCloud.length : k === "upLocal" ? plan.meta.toLocal.length : 0);
  return { toCloud: n("upCloud"), toLocal: n("upLocal"), deletedInCloud: n("delCloud"), deletedLocally: n("delLocal") };
}
