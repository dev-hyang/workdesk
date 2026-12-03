// State of the form page (#/form). The spec lives in memory only (typed secrets must not reach storage);
// only the page to return to is kept in sessionStorage so a refresh can send the user back there.
const RET = "wd.formReturn";
let current = null;

export const FORM_HASH = "#/form";

export function setForm(spec, returnHash) {
  current = { spec, returnHash };
  try { sessionStorage.setItem(RET, returnHash); } catch { /* private mode: fall back to Today */ }
}
export const getForm = () => current;
export const clearForm = () => { current = null; };
export function lastReturnHash() {
  try { return sessionStorage.getItem(RET) || "#/"; } catch { return "#/"; }
}

/** Fields may contain section markers `{ section: "Title" }`; returns [{ title, fields }] (a leading untitled group if no marker comes first). */
export function groupFields(fields) {
  const groups = [];
  for (const f of fields) {
    if (f.section !== undefined) groups.push({ title: f.section, fields: [] });
    else { if (!groups.length) groups.push({ title: "", fields: [] }); groups[groups.length - 1].fields.push(f); }
  }
  return groups;
}

/** True when the form values differ from the snapshot taken when the page opened. */
export const isDirty = (initial, now) => JSON.stringify(initial) !== JSON.stringify(now);
