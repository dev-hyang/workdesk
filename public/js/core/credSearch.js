// Search for the Integrations › Vaults page: credentials of every client / vendor, by metadata only (never secrets).
import { norm, scoreFields } from "./search.js";
import { credMap, mapLabel, resolveEnv } from "./credModel.js";

/** The environment type ("dev" | "sandbox" | "live" | "") a credential belongs to. */
export const credEnv = (data, c) => resolveEnv(data, c)?.env || "";

const mapName = (data, c) => { const m = credMap(data, c); return m ? mapLabel(m) : ""; };

/** filters: { q, kind: "client"|"vendor"|"", env, partyId }. Returns [{ cred, party }] best match first, then party name, then label. */
export function searchCreds(data, { q = "", kind = "", env = "", partyId = "" } = {}) {
  const parties = new Map(data.party.map((p) => [p.id, p]));
  const f = (text, w, fuzzy = false) => ({ text: norm(text), w, fuzzy });
  const out = [];
  for (const cred of data.credential) {
    const party = parties.get(cred.party_id);
    if (!party || (partyId && party.id !== partyId)) continue;
    if (kind && (kind === "client" ? party.kind === "vendor" : party.kind !== kind)) continue;
    if (env && credEnv(data, cred) !== env) continue;
    const s = scoreFields(q, [f(cred.label, 3, true), f(party.name, 2, true), f(party.short_name, 2, true), f(cred.username, 2), f(cred.client_id, 2), f(mapName(data, cred), 2, true), f(cred.notes, 0.5)]);
    if (s) out.push({ cred, party, s });
  }
  out.sort((a, b) => b.s - a.s || a.party.name.localeCompare(b.party.name) || a.cred.label.localeCompare(b.cred.label, undefined, { numeric: true }));
  return out.map(({ cred, party }) => ({ cred, party }));
}
