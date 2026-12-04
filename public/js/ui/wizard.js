// Client / vendor onboarding wizard: basics · details · contacts · tenant mapping · review. Replaces the old single party form.
// The page is a form-page spec with its own render(): the host (formPage.js) calls it again after a language switch.
import { t } from "../core/i18n.js";
import { uuid } from "../core/util.js";
import { blankMap, LAST_STEP } from "../core/wizardLogic.js";
import { toggleSection, finishSection, openAll, closeAll } from "../core/reviewLogic.js";
import { changed } from "./linkForms.js";
import { openForm } from "./formKit.js";
import { openConfirm } from "./confirmDialog.js";
import { newWizard, isDirty, saveWizard } from "./wizardState.js";
import { wizardHtml } from "./wizardView.js";
import { revealCurrentStep } from "./stepper.js";
import { openContactEditor, commitContact, removeContact } from "./wizardContacts.js";
import { defaultStageId } from "./mapFields.js";
import { applyPick } from "./contactPick.js";

const REVIEW_SECTIONS = 4;

/** Value of a changed input: text -> trimmed or null; checkbox groups are collected from the page. */
function readInput(el, form) {
  if (el.type === "checkbox" && el.name === "integration_types") return [...form.querySelectorAll(`[name="${el.name}"]:checked`)].map((x) => x.value);
  if (el.type === "checkbox") return el.checked ? 1 : 0;
  return el.value.trim() === "" ? null : el.value.trim();
}

/** Why the user cannot leave this step yet (translation keys): invalid fields on the page, a missing name, an editor still open. */
function blockers(w, root) {
  const form = root.querySelector(".wiz-form");
  if (form && !form.reportValidity()) return [w.step === 0 ? "wiz.errBasics" : "wiz.errFields"];
  if (!w.values.name) return ["wiz.errBasics"];
  return w.edit || w.cedit ? ["wiz.errEditing"] : [];
}

export function partyWizard(p = null, defaults = {}) {
  const w = newWizard(p, defaults);
  openForm({ title: t(p ? "title.party.edit" : "title.party.new"), render: (root, host) => draw(root, host, w) });
}

function draw(root, host, w) {
  root.innerHTML = wizardHtml(w);
  host.guard(() => isDirty(w));
  const again = (focus = "") => { w.focus = focus; draw(root, host, w); };
  if (w.focus) root.querySelector(`[name="${w.focus}"]`)?.focus();
  else if (w.cedit) root.querySelector(".contact-editor input")?.focus();
  else if (w.edit) root.querySelector(".map-editor input,.map-editor select")?.focus();
  w.focus = "";
  revealCurrentStep(root);   // on a phone the stepper scrolls sideways: keep the current step in view
  if (w.errors.includes("wiz.errEditing")) root.querySelector(".contact-editor,.map-editor")?.scrollIntoView({ block: "center", behavior: "smooth" });   // blocked by an open editor: show which one
  const run = (act, el) => runAct(act, el, root, host, w, again);
  root.onclick = (e) => { const b = e.target.closest("[data-act]"); if (b) run(b.dataset.act, b); };
  root.oninput = root.onchange = (e) => { if (e.target.matches("[data-pick]")) { applyPick(w, e.target.value); return again(); } onEdit(e, w); };
  root.onsubmit = (e) => {   // Enter inside a form: finish the open editor, else go on
    e.preventDefault();
    if (e.target.matches(".contact-editor")) return commitEditor(root, w, again, ".contact-editor", () => commitContact(w));
    if (e.target.matches(".map-editor")) return commitEditor(root, w, again, ".map-editor", () => commitMap(w));
    run(w.step < LAST_STEP && !w.editing ? "next" : "save");
  };
}

function onEdit(e, w) {
  const el = e.target;
  if (!el.name) return;
  const ce = el.closest(".contact-editor"), me = el.closest(".map-editor");
  if (ce) w.cedit.draft[el.name] = readInput(el, ce);
  else if (me) w.edit.draft[el.name] = readInput(el, me);
  else w.values[el.name] = readInput(el, el.closest("form"));
}

function commitMap(w) {
  const draft = { ...w.edit.draft }, i = w.maps.findIndex((m) => m.id === draft.id);
  if (i >= 0) w.maps[i] = draft; else w.maps.push(draft);
  w.edit = null;
}

function commitEditor(root, w, again, selector, apply) {
  if (!root.querySelector(selector).reportValidity()) return;
  apply(); w.errors = [];
  again();
}

function go(w, root, step, again) {
  if (step > w.step) { const bad = blockers(w, root); if (bad.length) { w.errors = bad; return again(); } }
  w.errors = []; w.step = step; again();
  window.scrollTo(0, 0);
}

async function save(w, root, host, again) {
  const bad = blockers(w, root);
  if (bad.length) { w.step = !w.values.name ? 0 : w.cedit ? 2 : w.edit ? 3 : w.step; w.errors = bad; return again(); }
  const btn = root.querySelector('[data-act="save"]'); if (btn) btn.disabled = true;
  try {
    await saveWizard(w);
    await changed("common.saved");
    if (w.editing) host.leave(); else location.hash = `#/p/${w.id}`;
  } catch (ex) { w.errors = [t("err.generic", { msg: ex.message })]; if (btn) btn.disabled = false; again(); }
}

function reviewAct(act, b, w) {
  const i = Number(b?.dataset.i);
  if (act === "review-toggle") w.review = toggleSection(w.review, i);
  if (act === "review-done") w.review = finishSection(w.review, i, REVIEW_SECTIONS);
  if (act === "review-open-all") w.review = openAll(w.review, REVIEW_SECTIONS);
  if (act === "review-close-all") w.review = closeAll(w.review);
}

const dropTenantContacts = (w, mapId) => { w.contacts = w.contacts.filter((c) => c.map_id !== mapId); w.cedit = null; };

function editorAct(act, b, w) {
  const id = b?.dataset.id;
  if (act === "add-map") { const nid = uuid(); w.edit = { id: nid, isNew: true, draft: blankMap(nid, defaultStageId()) }; }
  if (act === "open-map") { const m = w.maps.find((x) => x.id === id); w.edit = w.edit?.id === id ? null : { id, isNew: false, draft: { ...m } }; }
  if (act === "map-cancel") { if (w.edit.isNew) dropTenantContacts(w, w.edit.id); w.edit = null; }   // a mapping that was never added keeps no contacts
  if (act === "map-remove") { dropTenantContacts(w, w.edit.draft.id); w.maps = w.maps.filter((m) => m.id !== w.edit.draft.id); w.edit = null; }
  if (act === "add-contact") openContactEditor(w, { side: b.dataset.side, uuid: uuid(), mapId: b.dataset.map || null });
  if (act === "open-contact") openContactEditor(w, { id });
  if (act === "contact-cancel") w.cedit = null;
  if (act === "contact-remove") removeContact(w);
}

function runAct(act, b, root, host, w, again) {
  if (act === "cancel") return isDirty(w) ? openConfirm({ title: t("form.discardTitle"), message: t("form.discardMsg"), okLabel: t("form.discard"), onOk: host.leave }) : host.leave();
  if (act === "next") return go(w, root, Math.min(w.step + 1, LAST_STEP), again);
  if (act === "back") return go(w, root, Math.max(w.step - 1, 0), again);
  if (act === "step") return go(w, root, Number(b.dataset.step), again);
  if (act === "save") return save(w, root, host, again);
  (act.startsWith("review") ? reviewAct : editorAct)(act, b, w);
  again();
}
