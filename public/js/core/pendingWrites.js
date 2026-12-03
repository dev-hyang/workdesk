// Web mode: remember what this page just wrote so memory can be updated without re-reading tables from the cloud.
// A save is then one request (the upsert, which returns the stored row) instead of one plus a re-read of everything loaded.
import { MODE } from "./mode.js";

const queue = [];
const note = (w) => { if (MODE === "cloud") queue.push(w); };   // local mode re-reads everything anyway

export const noteSave = (table, row) => note(row ? { op: "save", table, row } : { op: "stale", table });
export const noteDelete = (table, id) => note({ op: "del", table, id });
export const noteMeta = (key, value) => note({ op: "meta", key, value: value || null });
export const clearPending = () => { queue.length = 0; };

/** Tables whose rows the database removes or changes along with a deleted row (cascade / set null). Re-read only when such a delete happens. */
const DEPENDENTS = {
  party: ["contact", "environment", "credential", "trace", "tenant_map", "integration", "integration_step", "integration_item"],
  integration: ["integration_step", "integration_item"],
  integration_step: ["integration_item"],
  link_group: ["quick_link", "link_group"],
  tenant_map: ["contact", "integration"],
};

/** Applies the queued writes to `data` (only tables that are in memory) and empties the queue. Returns tables that must be re-read. */
export function applyPending(data, loaded) {
  const stale = new Set();
  for (const w of queue.splice(0)) {
    if (w.op === "meta") { if (w.value === null) delete data.meta[w.key]; else data.meta[w.key] = w.value; continue; }
    if (!loaded.has(w.table)) continue;
    if (w.op === "stale") stale.add(w.table);
    else if (w.op === "save") upsertInto(data[w.table], w.row);
    else { data[w.table] = data[w.table].filter((r) => r.id !== w.id); (DEPENDENTS[w.table] || []).forEach((t) => loaded.has(t) && stale.add(t)); }
  }
  return [...stale];
}

function upsertInto(rows, row) {
  const i = rows.findIndex((r) => r.id === row.id);
  if (i < 0) rows.push(row); else rows[i] = row;
}
