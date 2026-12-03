// State + saving of the client / vendor onboarding wizard. The state lives in memory for as long as the page is open,
// so a language switch (which redraws the page) never loses anything that was typed.
import { uuid } from "../core/util.js";
import { saveRow, deleteRow } from "../core/api.js";
import { childrenOf } from "../core/state.js";
import { partyRow, mapRow, mapChanges, snapshot } from "../core/wizardLogic.js";
import { contactRow } from "./contactFields.js";

const NEW_PARTY = { kind: "client", status: "activated", stage: "initiated", platform_type: null, direct_map: 0, integration_types: [] };

/** p = existing party to edit (null = create); defaults = values for a new one (e.g. { kind } from the page it was started on). */
export function newWizard(p = null, defaults = {}) {
  const values = p ? { ...p, integration_types: [...(p.integration_types || [])] } : { ...NEW_PARTY, ...defaults };
  const copy = (table) => (p ? childrenOf(table, p.id).map((r) => ({ ...r })) : []);
  const maps = copy("tenant_map"), contacts = copy("contact");
  const w = { id: p?.id || uuid(), editing: !!p, step: 0, values, maps, contacts, original: maps.map((m) => ({ ...m })), originalContacts: contacts.map((c) => ({ ...c })),
    edit: null, cedit: null, errors: [], focus: "", review: { open: [0], checked: [] } };
  w.initial = snapshot(values, maps, contacts);
  return w;
}

export const isDirty = (w) => snapshot(w.values, w.maps, w.contacts) !== w.initial;

/** Party first (the mappings and contacts point at it), then the lists; removed rows last. */
export async function saveWizard(w) {
  await saveRow("party", w.id, partyRow(w.values));
  const m = mapChanges(w.original, w.maps), c = mapChanges(w.originalContacts, w.contacts);
  for (const x of m.upsert) await saveRow("tenant_map", x.id, mapRow(x, w.id));
  for (const x of c.upsert) await saveRow("contact", x.id, contactRow(x, w.id, x.side));
  for (const id of c.remove) await deleteRow("contact", id);   // before the mappings: a mapping takes its contacts with it
  for (const id of m.remove) await deleteRow("tenant_map", id);
}
