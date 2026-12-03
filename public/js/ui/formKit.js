// Forms are pages (#/form), not dialogs. Callers describe the form with openForm(); formPage.js draws it.
import { setForm, FORM_HASH } from "../core/formState.js";
export { readForm } from "./formFields.js";
export { openConfirm } from "./confirmDialog.js";

/** openForm({ title, fields, values, onSave(values), onDelete?, deleteName? }) — fields may hold `{ section }` markers. */
export function openForm(spec) {
  setForm(spec, location.hash || "#/");
  location.hash = FORM_HASH;
}
