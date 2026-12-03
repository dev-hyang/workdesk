import { loadAll } from "./api.js";

/** In-memory copy of the whole (small) dataset; the UI reads from here and calls refresh() after writes. */
export const data = { party: [], contact: [], environment: [], credential: [], link_group: [], quick_link: [], trace: [], enum_option: [], tenant_map: [], integration: [], integration_step: [], integration_item: [], vault_item: [], usage: [], meta: {} };

export async function refresh() {
  Object.assign(data, await loadAll());
}

export const partyById = (id) => data.party.find((p) => p.id === id);
export const childrenOf = (table, partyId) => data[table].filter((r) => r.party_id === partyId);
