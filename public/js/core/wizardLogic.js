// Pure rules of the client / vendor onboarding wizard (no DOM): what is required, what changed, what gets saved.
export const MAP_COLS = ["src_name", "src_id", "contact_name", "contact_email", "contact_phone", "lessen_name", "lessen_code", "lessen_id", "stage_id", "notes"];
export const PARTY_COLS = ["kind", "name", "short_name", "code", "external_id", "email", "onboarding_date", "live_date", "stage", "platform_type", "direct_map", "status", "integration_types", "address", "notes"];

/** True when the platform maps straight to ONE Lessen client / vendor (the checkbox on step 1). */
export const isDirect = (v) => Number(v?.direct_map) === 1;

/** The mapping section shows for a platform (multi / single), or whenever mappings already exist. */
export const showMapping = (v, maps) => !!v.platform_type || maps.length > 0;

/** Reasons the first step cannot continue yet: [{ key }] (keys are translated by the screen). Empty = fine. */
export function stepProblems(v, maps) {
  const out = [];
  if (!v.platform_type || !isDirect(v)) return out;
  if (maps.length === 0) out.push({ key: "wiz.errNeedMap" });
  if (maps.length > 1) out.push({ key: "wiz.errOneMap" });
  if (maps.some((m) => !String(m.src_id ?? "").trim())) out.push({ key: "wiz.errSrcId" });
  return out;
}

/** Row sent to the API: only party columns; the checkbox becomes 1 / 0 (null when there is no platform type). */
export function partyRow(v) {
  const row = Object.fromEntries(PARTY_COLS.filter((k) => k in v).map((k) => [k, v[k] ?? null]));
  row.direct_map = v.platform_type ? (isDirect(v) ? 1 : 0) : null;
  return row;
}

/** Row sent to the API for one mapping. */
export const mapRow = (m, partyId) => ({ party_id: partyId, ...Object.fromEntries(MAP_COLS.map((k) => [k, m[k] === "" ? null : m[k] ?? null])) });

/** What to write when the wizard saves: mappings to upsert (all current) and ids that were removed. */
export function mapChanges(original, current) {
  const keep = new Set(current.map((m) => m.id));
  return { upsert: current, remove: original.filter((m) => !keep.has(m.id)).map((m) => m.id) };
}

/** A blank mapping; stageId is the default tenant status. */
export const blankMap = (id, stageId = null) => ({ id, ...Object.fromEntries(MAP_COLS.map((k) => [k, null])), stage_id: stageId });

/** Stable text of the wizard state, for "did anything change?". */
export const snapshot = (v, maps) => JSON.stringify([v, maps.map((m) => [m.id, ...MAP_COLS.map((k) => m[k] ?? null)])]);
