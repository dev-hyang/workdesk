import { loadAll, loadTables } from "./api.js";
import { MODE } from "./mode.js";

/** In-memory copy of the tables the current page needs; the UI reads from here and calls refresh() after writes.
 *  Local mode loads everything in one call (the server is on this computer); the web loads per page, see core/pageTables.js. */
export const data = { party: [], contact: [], environment: [], credential: [], link_group: [], quick_link: [], trace: [], enum_option: [], tenant_map: [], integration: [], integration_step: [], integration_item: [], vault_item: [], usage: [], meta: {} };

const loaded = new Set();

/** Makes sure these tables are in memory (web: fetches only the missing ones, in parallel; local: everything once). */
export async function ensure(tables = []) {
  if (MODE !== "cloud") {
    if (!loaded.has("*")) { Object.assign(data, await loadAll()); loaded.add("*"); }
    return;
  }
  const want = ["meta", ...tables].filter((t) => !loaded.has(t));
  if (!want.length) return;
  Object.assign(data, await loadTables(want));
  want.forEach((t) => loaded.add(t));
}

/** Reloads what is in memory (after a save or delete). */
export async function refresh() {
  if (MODE !== "cloud") { Object.assign(data, await loadAll()); loaded.add("*"); return; }
  Object.assign(data, await loadTables([...loaded]));
}

export const partyById = (id) => data.party.find((p) => p.id === id);
export const childrenOf = (table, partyId) => data[table].filter((r) => r.party_id === partyId);
