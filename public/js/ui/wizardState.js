// State + saving of the client / vendor onboarding wizard. The state lives in memory for as long as the page is open,
// so a language switch (which redraws the page) never loses anything that was typed.
import { uuid } from "../core/util.js";
import { saveRow, deleteRow } from "../core/api.js";
import { childrenOf } from "../core/state.js";
import { partyRow, mapRow, mapChanges, snapshot } from "../core/wizardLogic.js";

const NEW_PARTY = { kind: "client", status: "activated", stage: "initiated", platform_type: null, direct_map: 0, integration_types: [] };

/** p = existing party to edit (null = create); defaults = values for a new one (e.g. { kind } from the page it was started on). */
export function newWizard(p = null, defaults = {}) {
  const values = p ? { ...p, integration_types: [...(p.integration_types || [])] } : { ...NEW_PARTY, ...defaults };
  const maps = p ? childrenOf("tenant_map", p.id).map((m) => ({ ...m })) : [];
  const w = { id: p?.id || uuid(), editing: !!p, step: 0, values, maps, original: maps.map((m) => ({ ...m })), edit: null, errors: [], focus: "" };
  w.initial = snapshot(values, maps);
  return w;
}

export const isDirty = (w) => snapshot(w.values, w.maps) !== w.initial;

/** Party first (the mappings point at it), then the mappings; removed mappings last. */
export async function saveWizard(w) {
  await saveRow("party", w.id, partyRow(w.values));
  const { upsert, remove } = mapChanges(w.original, w.maps);
  for (const m of upsert) await saveRow("tenant_map", m.id, mapRow(m, w.id));
  for (const id of remove) await deleteRow("tenant_map", id);
}
