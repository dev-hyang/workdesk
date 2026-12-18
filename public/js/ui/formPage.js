// The create / edit page: ‹ Back + title (+ ⋯ Delete), sections as cards, Cancel · Save fixed above the tab bar on a phone.
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { formBar, formMenu } from "../../shared/ui-form.js";
import { applyWhen } from "./formWhen.js";
import { getForm, setForm, clearForm, lastReturnHash, groupFields, isDirty, FORM_HASH } from "../core/formState.js";
import { field, readForm } from "./formFields.js";
import { openConfirm } from "./confirmDialog.js";
import { rebuildForm } from "./formKit.js";

// Once per opened form: history.back() is async, so a second call before the hash changes would go back one page too many.
let left = false;
const leave = () => { window.onbeforeunload = null; if (left || location.hash !== FORM_HASH) return; left = true; history.back(); };

function html(spec) {
  const menu = spec.onDelete ? formMenu([{ label: t("common.delete"), attrs: 'data-act="del"', tone: "danger" }], { label: t("common.more") }) : "";
  const cards = groupFields(spec.fields).map((g) => `<section class="card">${g.title ? `<h2 class="fsec">${esc(g.title)}</h2>` : ""}<div class="grid">${g.fields.map((f) => field(f, spec.values || {})).join("")}</div></section>`).join("");
  const again = spec.again ? { role: "extra", label: spec.again.label, attrs: 'data-act="again"' } : null;
  const bar = formBar("edit", [{ role: "cancel", label: t("common.cancel"), attrs: 'data-act="cancel"' }, again, { role: "save", label: t("common.save"), attrs: 'type="submit"' }]);
  return `<div class="page-head formhead"><div class="back-title"><button type="button" class="ui-btn" data-tone="ghost" data-act="cancel" aria-label="${esc(t("common.back"))}">‹ <span>${esc(t("common.back"))}</span></button><h1>${esc(spec.title)}</h1></div>${menu}</div>${spec.context ? '<div class="form-ctx"></div>' : ""}
    <form class="formpage" autocomplete="off">${cards}<p class="form-err" role="alert" hidden></p>${bar}</form>`;
}

let againNext = false;   // the "save and add another" button was pressed
let baseline = null;   // what the form held when it was first opened (survives a language rebuild)

/** Wizard-style specs draw themselves: spec.render(root, { leave, guard(dirty) }). */
const hostCtx = { leave, guard: (dirty) => { window.onbeforeunload = (e) => { if (dirty()) { e.preventDefault(); e.returnValue = ""; } }; guardLinks(null, dirty); } };

export function renderFormPage(root, rebuilt = false) {
  const cur = getForm();
  if (!cur) { location.replace(lastReturnHash()); return; }   // refreshed / opened directly: nothing to edit any more
  left = false;
  const { spec } = cur;
  if (spec.render) return spec.render(root, hostCtx);
  root.innerHTML = html(spec);
  const form = root.querySelector("form"), err = form.querySelector(".form-err");
  const ctx = root.querySelector(".form-ctx"), paintCtx = () => { if (ctx) ctx.innerHTML = spec.context(readForm(form, spec.fields.filter((f) => f.name))); };
  applyWhen(form); paintCtx(); form.addEventListener("change", () => { applyWhen(form); paintCtx(); });
  const fields = spec.fields.filter((f) => f.name), snap = (rebuilt && baseline) || readForm(form, fields);
  baseline = snap;
  const dirty = () => isDirty(snap, readForm(form, fields));
  window.onbeforeunload = (e) => { if (dirty()) { e.preventDefault(); e.returnValue = ""; } };
  const cancel = () => (dirty() ? openConfirm({ title: t("form.discardTitle"), message: t("form.discardMsg"), okLabel: t("form.discard"), onOk: leave }) : leave());
  root.onclick = (e) => {
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (act === "cancel") cancel();
    if (act === "again") { againNext = true; form.requestSubmit(); }
    if (act === "del") openConfirm({ title: t("common.confirmDelete", { name: spec.deleteName || "" }), message: t("common.confirmDeleteMsg"), okLabel: t("common.delete"), onOk: async () => { await spec.onDelete(); leave(); } });
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    err.hidden = true;
    const btn = form.querySelector("[type=submit]"); btn.disabled = true;
    const keep = againNext; againNext = false;
    try {
      const res = await spec.onSave(readForm(form, fields));
      if (!keep) return leave();
      setForm(spec.again.next(res), cur.returnHash); baseline = null; renderFormPage(root);   // same page, next account, scope and environment kept
    } catch (ex) { err.textContent = t("err.generic", { msg: ex.message }); err.hidden = false; btn.disabled = false; }
  };
  guardLinks(root, dirty);
  if (!rebuilt) form.querySelector("input,select,textarea")?.focus();
}

/** The language was switched while a form is open: redraw it in the new language, keeping what was typed. */
export function rerenderForm(root) {
  const cur = getForm(), form = root.querySelector("form.formpage");
  if (cur?.spec.render) return cur.spec.render(root, hostCtx);
  if (!cur || !form) return;
  const typed = readForm(form, cur.spec.fields.filter((f) => f.name));
  if (rebuildForm(typed)) renderFormPage(root, true);
}

/** In-app links (tabs, menus) while the form has unsaved changes: ask before leaving. */
let linkGuard = null;
function guardLinks(root, dirty) {
  if (linkGuard) document.removeEventListener("click", linkGuard, true);
  linkGuard = (e) => {
    const a = e.target.closest?.("a[href^='#/']");
    if (!a || root?.contains(a) || !dirty()) return;
    e.preventDefault(); e.stopPropagation();
    openConfirm({ title: t("form.discardTitle"), message: t("form.discardMsg"), okLabel: t("form.discard"), onOk: () => { window.onbeforeunload = null; location.hash = a.getAttribute("href"); } });
  };
  document.addEventListener("click", linkGuard, true);
}

/** Called by the router when the user is on any other page: forget the form and its warning. */
export function dropForm() {
  window.onbeforeunload = null; clearForm();
  if (linkGuard) { document.removeEventListener("click", linkGuard, true); linkGuard = null; }
}
