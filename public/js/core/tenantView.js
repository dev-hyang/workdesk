// Pure: the two ways to read the same tenant mappings on the Clients / Vendors lists.
//   Platform view: party cards with their tenants nested inside.
//   Client view:   one card per tenant mapping (platform shown as a tag); parties without any mapping stay as their own card.
import { norm } from "./search.js";

/** Tenant mappings of one party, in the order they were created. */
export const mapsOf = (data, partyId) => (data.tenant_map || []).filter((m) => m.party_id === partyId);

/** Contacts of one tenant mapping, source side first (the source tenant's contact, then the Lessen owner). */
export const tenantContacts = (data, mapId) => (data.contact || []).filter((c) => c.map_id === mapId).sort((a, b) => (a.side === b.side ? 0 : a.side === "party" ? -1 : 1));

/** Name of the source tenant's contact, for the one-line summaries ("" when there is none). */
export const sourceContactName = (data, mapId) => tenantContacts(data, mapId).find((c) => c.side === "party")?.full_name || "";

/** Onboarding (go-live) date of one tenant mapping: its own integration's Go live step; falls back to the platform's live date. Returns { date, fromPlatform } or null. */
export function tenantOnboarding(data, m, party) {
  const it = (data.integration || []).find((i) => i.map_id === m.id);
  const step = it && (data.integration_step || []).find((s) => s.integration_id === it.id && s.step === "go_live");
  const own = step && (step.done_on || step.started_on);
  if (own) return { date: own.slice(0, 10), fromPlatform: false };
  return party?.live_date ? { date: party.live_date.slice(0, 10), fromPlatform: true } : null;
}

const haystack = (m, p, data) => norm([m.src_name, m.src_id, ...tenantContacts(data, m.id).flatMap((c) => [c.full_name, c.email]), m.lessen_name, m.lessen_code, m.tenant_type, m.lessen_id, p.name, p.short_name, p.code].filter(Boolean).join(" "));

/**
 * Entries of the Client view.
 * parties = parties passing the dropdown filters (no text query); matched = Set of party ids matching the text query, or null when there is none.
 * A tenant is kept when its party matches the query (then all its tenants show) or the tenant itself contains every query word.
 * Returns [{ party, map }] where map is null for a party that has no tenant mappings.
 */
export function clientEntries(data, parties, matched, q = "") {
  const tokens = norm(q).split(/\s+/).filter(Boolean);
  const out = [];
  for (const p of parties) {
    const maps = mapsOf(data, p.id);
    if (!maps.length) { if (!matched || matched.has(p.id)) out.push({ party: p, map: null }); continue; }
    for (const m of maps) {
      const hay = tokens.length ? haystack(m, p, data) : "";
      if (!matched || matched.has(p.id) || tokens.every((tok) => hay.includes(tok))) out.push({ party: p, map: m });
    }
  }
  return out;
}
