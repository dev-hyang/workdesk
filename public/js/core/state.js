import { loadAll, loadTables } from "./api.js";
import { MODE } from "./mode.js";
import { applyPending, clearPending } from "./pendingWrites.js";
import { rememberWorkspace, setReadOnly, overlayMeta, currentOf } from "./workspace.js";

/** In-memory copy of the tables the current page needs; the UI reads from here and calls refresh() after writes.
 *  Local mode loads everything in one call (the server is on this computer); the web loads per page, see core/pageTables.js. */
export const data = { workspace: [], current: "", party: [], contact: [], environment: [], credential: [], link_group: [], quick_link: [], trace: [], enum_option: [], tenant_map: [], integration: [], integration_step: [], integration_item: [], vault_item: [], usage: [], meta: {} };

const loaded = new Set();

/** Take a local snapshot into memory and remember which employer it was for (the server may have mapped an old id to the first one). */
function adopt(snapshot) {
  Object.assign(data, snapshot);
  if (snapshot.current !== undefined) rememberWorkspace(snapshot.current);   // "" = the cloud has no employers yet: nothing to stamp
  overlayMeta(data);
  setReadOnly(currentOf(data)?.status === "ended");
}

/** Make another employer the current one and reload its data. */
export async function switchWorkspace(id) {
  rememberWorkspace(id);
  if (MODE === "cloud") { loaded.clear(); return; }   // the web re-reads each page's tables for the new employer when it opens
  await refresh();
}

/** Makes sure these tables are in memory (web: fetches only the missing ones, in parallel; local: everything once). */
export async function ensure(tables = []) {
  if (MODE !== "cloud") {
    if (!loaded.has("*")) { adopt(await loadAll()); loaded.add("*"); }
    return;
  }
  const want = ["meta", "workspace", ...tables].filter((t) => !loaded.has(t));
  if (!want.length) return;
  adopt(await loadTables(want));
  want.forEach((t) => loaded.add(t));
}

/** After a save or delete. Local: re-read everything. Web: apply what was just written to memory (no request), and re-read
 *  only tables a delete changed behind our back (cascades). */
export async function refresh() {
  if (MODE !== "cloud") { clearPending(); adopt(await loadAll()); loaded.add("*"); return; }
  const stale = applyPending(data, loaded);
  if (stale.length) adopt(await loadTables(stale));
}

export const partyById = (id) => data.party.find((p) => p.id === id);
export const childrenOf = (table, partyId) => data[table].filter((r) => r.party_id === partyId);
