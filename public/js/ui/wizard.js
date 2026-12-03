// Client / vendor onboarding wizard: step 1 = basics + platform mapping, step 2 = details. Replaces the old single party form.
// The page is a form-page spec with its own render(): the host (formPage.js) calls it again after a language switch.
import { t } from "../core/i18n.js";
import { uuid } from "../core/util.js";
import { stepProblems, blankMap, isDirect } from "../core/wizardLogic.js";
import { changed } from "./linkForms.js";
import { openForm } from "./formKit.js";
import { openConfirm } from "./confirmDialog.js";
import { newWizard, isDirty, saveWizard } from "./wizardState.js";
import { wizardHtml } from "./wizardView.js";
import { defaultStageId } from "./mapFields.js";

/** Value of a changed input: text -> trimmed or null; checkbox groups are collected from the page. */
function readInput(el, form) {
  if (el.type === "checkbox" && el.name === "integration_types") return [...form.querySelectorAll(`[name="${el.name}"]:checked`)].map((x) => x.value);
  if (el.type === "checkbox") return el.checked ? 1 : 0;
  return el.value.trim() === "" ? null : el.value.trim();
}

/** Why the user cannot leave step 1 yet (translation keys), checking the open mapping editor first. */
function blockers(w, root) {
  const form = root.querySelector('.wiz-form[data-step="0"]');
  if (w.step === 0 && form && !form.reportValidity()) return ["wiz.errBasics"];
  if (w.edit) return ["wiz.errEditing"];
  return stepProblems(w.values, w.maps).map((p) => p.key);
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
  else if (w.edit) root.querySelector(".map-editor input,.map-editor select")?.focus();
  w.focus = "";
  const run = (act, el) => runAct(act, el, root, host, w, again);
  root.onclick = (e) => { const b = e.target.closest("[data-act]"); if (b) run(b.dataset.act, b); };
  root.oninput = root.onchange = (e) => onEdit(e, w, again);
  root.onsubmit = (e) => {   // Enter inside a form: finish the mapping editor, else go on
    e.preventDefault();
    if (e.target.matches(".map-editor")) return commitMap(root, w, again);
    run(w.step === 0 && !w.editing ? "next" : "save");
  };
}

function onEdit(e, w, again) {
  const el = e.target;
  if (!el.name) return;
  const editor = el.closest(".map-editor");
  if (editor) { w.edit.draft[el.name] = readInput(el, editor); return; }
  w.values[el.name] = readInput(el, el.closest("form"));
  if (e.type === "change" && ["platform_type", "direct_map"].includes(el.name)) again(el.name);   // the mapping section depends on both
}

function commitMap(root, w, again) {
  const form = root.querySelector(".map-editor");
  if (!form.reportValidity()) return;
  const draft = { ...w.edit.draft }, i = w.maps.findIndex((m) => m.id === draft.id);
  if (i >= 0) w.maps[i] = draft; else w.maps.push(draft);
  w.edit = null; w.errors = [];
  again();
}

function go(w, root, step, again) {
  if (step > w.step) { const bad = blockers(w, root); if (bad.length) { w.errors = bad; return again(); } }
  w.errors = []; w.step = step; again();
  window.scrollTo(0, 0);
}

async function save(w, root, host, again) {
  const bad = w.step === 0 ? blockers(w, root) : stepProblems(w.values, w.maps).map((p) => p.key);
  if (!w.values.name) bad.unshift("wiz.errBasics");
  if (bad.length) { w.step = 0; w.errors = [...new Set(bad)]; return again(); }
  const btn = root.querySelector('[data-act="save"]'); if (btn) btn.disabled = true;
  try {
    await saveWizard(w);
    await changed("common.saved");
    if (w.editing) host.leave(); else location.hash = `#/p/${w.id}`;
  } catch (ex) { w.errors = [t("err.generic", { msg: ex.message })]; if (btn) btn.disabled = false; again(); }
}

function runAct(act, b, root, host, w, again) {
  const id = b?.dataset.id;
  if (act === "cancel") return isDirty(w) ? openConfirm({ title: t("form.discardTitle"), message: t("form.discardMsg"), okLabel: t("form.discard"), onOk: host.leave }) : host.leave();
  if (act === "next") return go(w, root, 1, again);
  if (act === "back") return go(w, root, 0, again);
  if (act === "step") return go(w, root, Number(b.dataset.step), again);
  if (act === "save") return save(w, root, host, again);
  if (act === "add-map") { const nid = uuid(); w.edit = { id: nid, isNew: true, draft: blankMap(nid, defaultStageId()) }; return again(); }
  if (act === "open-map") { const m = w.maps.find((x) => x.id === id); w.edit = w.edit?.id === id ? null : { id, isNew: false, draft: { ...m } }; return again(); }
  if (act === "map-cancel") { w.edit = null; return again(); }
  if (act === "map-remove") { w.maps = w.maps.filter((m) => m.id !== w.edit.draft.id); w.edit = null; return again(); }
}
