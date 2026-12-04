// "Pick an existing contact" dropdown at the top of a NEW contact editor (searchable, shared ui-select control).
// Party side: contacts already on this platform (this wizard + saved). Lessen side: every Lessen contact known so far.
// The first option is always "Add new contact" (type the person in by hand).
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data } from "../core/state.js";
import { contactLine, CONTACT_COLS } from "./contactFields.js";

const keyOf = (c) => `${(c.full_name || "").trim().toLowerCase()}|${(c.email || "").trim().toLowerCase()}`;

/** Distinct people the user can reuse for `side` (the one being edited is left out). */
export function pickPool(w, side) {
  const saved = (data.contact || []).filter((c) => c.side === side && (side === "lessen" || c.party_id === w.id));
  const seen = new Set(), out = [];
  for (const c of [...w.contacts.filter((x) => x.side === side && x.id !== w.cedit?.id), ...saved]) {
    const k = keyOf(c);
    if (!c.full_name || seen.has(k)) continue;
    seen.add(k); out.push(c);
  }
  return out;
}

export function pickHtml(w) {
  const pool = pickPool(w, w.cedit.side);
  if (!pool.length) return "";
  const opts = pool.map((c) => `<option value="${esc(c.id)}"${w.cedit.picked === c.id ? " selected" : ""}>${esc(contactLine(c))}</option>`).join("");
  return `<label class="fld full contact-pick"><span>${esc(t("contact.pick"))}</span><select data-pick data-search aria-label="${esc(t("contact.pick"))}"><option value="">${esc(t("contact.addNew"))}</option>${opts}</select></label>`;
}

/** Chosen id -> fill the draft with that person (empty id = blank form again). */
export function applyPick(w, id) {
  const src = id && pickPool(w, w.cedit.side).find((c) => c.id === id);
  for (const k of CONTACT_COLS) w.cedit.draft[k] = src ? src[k] ?? null : null;
  w.cedit.picked = src ? id : "";
}
