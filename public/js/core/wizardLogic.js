// Pure rules of the client / vendor onboarding wizard (no DOM): what changed, what gets saved.
// Steps: 0 basics · 1 details · 2 contacts · 3 tenant mapping · 4 review.
export const MAP_COLS = ["src_name", "src_id", "lessen_name", "lessen_code", "lessen_id", "stage_id", "notes"];
export const PARTY_COLS = ["kind", "name", "short_name", "code", "external_id", "email", "onboarding_date", "live_date", "stage", "platform_type", "direct_map", "status", "integration_types", "address", "notes"];
export const STEP_KEYS = ["basics", "details", "contacts", "mapping", "review"];
export const LAST_STEP = STEP_KEYS.length - 1;
export const CONTACT_SIDES = ["party", "lessen"];

/** Kept for parties saved earlier with the "maps directly" box: the mapping editor no longer asks for it. */
export const isDirect = (v) => Number(v?.direct_map) === 1;

/** The mapping section shows for a platform (multi / single), or whenever mappings already exist. */
export const showMapping = (v, maps) => !!v.platform_type || maps.length > 0;

/** Row sent to the API: only party columns; the old box stays as it was (null when there is no platform type). */
export function partyRow(v) {
  const row = Object.fromEntries(PARTY_COLS.filter((k) => k in v).map((k) => [k, v[k] ?? null]));
  row.direct_map = v.platform_type ? (isDirect(v) ? 1 : 0) : null;
  return row;
}

/** Row sent to the API for one mapping. */
export const mapRow = (m, partyId) => ({ party_id: partyId, ...Object.fromEntries(MAP_COLS.map((k) => [k, m[k] === "" ? null : m[k] ?? null])) });

/** What to write when the wizard saves a list (mappings, contacts): rows to upsert (all current) and ids that were removed. */
export function mapChanges(original, current) {
  const keep = new Set(current.map((m) => m.id));
  return { upsert: current, remove: original.filter((m) => !keep.has(m.id)).map((m) => m.id) };
}

/** A blank mapping; stageId is the default tenant status. */
export const blankMap = (id, stageId = null) => ({ id, ...Object.fromEntries(MAP_COLS.map((k) => [k, null])), stage_id: stageId });

/** A blank contact of one side (mapId = a contact of one tenant mapping, null = of the whole party). */
export const blankContact = (id, side, mapId = null) => ({ id, side, map_id: mapId, role: null, full_name: null, email: null, phone: null, address: null, notes: null });

/** Contacts of the whole party on one side, in the order they were added (tenant contacts are not included). */
export const contactsOf = (contacts, side) => contacts.filter((c) => c.side === side && !c.map_id);

/** Contacts of one tenant mapping, source side first. */
export const tenantContactsOf = (contacts, mapId) => contacts.filter((c) => c.map_id === mapId).sort((a, b) => (a.side === b.side ? 0 : a.side === "party" ? -1 : 1));

/** Stable text of the wizard state, for "did anything change?". */
export const snapshot = (v, maps, contacts = []) => JSON.stringify([v, maps.map((m) => [m.id, ...MAP_COLS.map((k) => m[k] ?? null)]),
  contacts.map((c) => [c.id, c.side, c.map_id, c.role, c.full_name, c.email, c.phone, c.address, c.notes].map((x) => x ?? null))]);
