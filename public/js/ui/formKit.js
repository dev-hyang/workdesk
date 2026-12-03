// Forms are pages (#/form), not dialogs. Callers describe the form with openForm(); formPage.js draws it.
import { setForm, getForm, FORM_HASH } from "../core/formState.js";
export { readForm } from "./formFields.js";
export { openConfirm } from "./confirmDialog.js";

let carry = null;   // { typed, returnHash } while a form is being rebuilt after a language switch

/**
 * openForm({ title, fields, values, onSave(values), onDelete?, deleteName?, rebuild? }) — fields may hold `{ section }` markers.
 * `rebuild` re-opens the same form (it just calls the opener again); the language switch uses it to redraw labels in the new language.
 * A spec may instead bring its own `render(root, ctx)` (the onboarding wizard) and then needs no `fields`.
 */
export function openForm(spec) {
  const again = carry; carry = null;
  if (again) spec = { ...spec, values: { ...(spec.values || {}), ...again.typed } };
  setForm(spec, again ? again.returnHash : location.hash || "#/");
  location.hash = FORM_HASH;
}

/** Redraw the open form after the language changed, keeping what was typed. False if this form cannot be rebuilt. */
export function rebuildForm(typed) {
  const cur = getForm();
  if (!cur?.spec.rebuild) return false;
  carry = { typed, returnHash: cur.returnHash };
  try { cur.spec.rebuild(); } finally { carry = null; }
  return true;
}
