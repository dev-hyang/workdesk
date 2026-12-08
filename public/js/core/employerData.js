// Export and erase of one employer's data (an ended employer). Pure helpers + the two actions on top of the api facade.
import { loadAll, deleteRow } from "./api.js";
import { SYNC_TABLES } from "../cloud/tables.js";

const CHILDREN_FIRST = ["vault_item", ...[...SYNC_TABLES].reverse().filter((t) => t !== "workspace")];

/** [[table, id], ...] in an order that never leaves a child behind its parent (sub-groups before their group). */
export function eraseOrder(slice) {
  const out = [];
  for (const table of CHILDREN_FIRST) {
    const rows = [...(slice[table] || [])];
    if (table === "link_group") rows.sort((a, b) => (b.parent_id ? 1 : 0) - (a.parent_id ? 1 : 0));
    for (const r of rows) out.push([table, r.id]);
  }
  return out;
}

/** The employer's rows as one JSON text. Secrets stay as ciphertext, exactly as stored. */
export function exportText(workspace, slice) {
  const tables = {};
  for (const t of ["vault_item", ...SYNC_TABLES.filter((x) => x !== "workspace")]) tables[t] = slice[t] || [];
  return JSON.stringify({ app: "workdesk", exported_at: new Date().toISOString(), employer: workspace, tables }, null, 2);
}

export async function exportEmployer(w) {
  const text = exportText(w, await loadAll(w.id));
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: `workdesk-${w.name.replace(/[^\w-]+/g, "_")}.json` });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Deletes every row of the employer (not the employer itself). Returns how many rows went. */
export async function eraseEmployer(w) {
  const order = eraseOrder(await loadAll(w.id));
  for (const [table, id] of order) await deleteRow(table, id, { force: true });
  return order.length;
}
