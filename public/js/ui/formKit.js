// Generic dialog form: describe fields, get a validated, accessible form in <dialog id="sheet">.
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { formBar, formMenu } from "../../shared/ui-form.js";

const sheet = () => document.getElementById("sheet");

function control(f, v) {
  const a = `name="${f.name}"${f.required ? " required" : ""}${f.placeholder ? ` placeholder="${esc(f.placeholder)}"` : ""}`;
  if (f.type === "select") return `<select ${a}>${f.options.map((o) => `<option value="${esc(o.v)}"${o.v === (v ?? "") ? " selected" : ""}>${esc(o.l)}</option>`).join("")}</select>`;
  if (f.type === "textarea") return `<textarea ${a} rows="${f.rows || 3}">${esc(v)}</textarea>`;
  if (f.type === "secret") return `<input type="password" autocomplete="new-password" spellcheck="false" ${a}>`;
  if (f.list) return `<input type="text" ${a} value="${esc(v)}" list="dl-${f.name}" autocomplete="off"><datalist id="dl-${f.name}">${f.list.map((x) => `<option value="${esc(x)}">`).join("")}</datalist>`;
  return `<input type="${f.type || "text"}" ${a} value="${esc(v)}">`;
}

function field(f, values) {
  const v = values[f.name];
  if (f.type === "checks") {
    const boxes = f.options.map((o) => `<label class="chk"><input type="checkbox" name="${f.name}" value="${esc(o.v)}"${(v || []).includes(o.v) ? " checked" : ""}> ${esc(o.l)}</label>`);
    return `<fieldset class="fld full"><legend>${esc(f.label)}</legend><div>${boxes.join("")}</div></fieldset>`;
  }
  const hint = f.hint ? `<small>${esc(f.hint)}</small>` : "";
  return `<label class="fld${f.full ? " full" : ""}"><span>${esc(f.label)}${f.required ? " *" : ""}</span>${control(f, v)}${hint}</label>`;
}

/** Form values: empty text -> null, checkbox groups -> arrays. */
export function readForm(form, fields) {
  const fd = new FormData(form), out = {};
  for (const f of fields) {
    if (f.type === "checks") out[f.name] = fd.getAll(f.name);
    else { const s = String(fd.get(f.name) ?? "").trim(); out[f.name] = s === "" ? null : s; }
  }
  return out;
}

function show(html) {
  const dlg = sheet();
  dlg.innerHTML = html;
  if (!dlg.open) dlg.showModal();
  return dlg;
}

// Clear the dialog on close so typed secrets do not linger in the DOM.
document.addEventListener("close", (e) => { if (e.target.id === "sheet") e.target.innerHTML = ""; }, true);

/** openForm({ title, fields, values, onSave(values), onDelete?, deleteName? }) */
export function openForm({ title, fields, values = {}, onSave, onDelete, deleteName = "" }) {
  const menu = onDelete ? formMenu([{ label: t("common.delete"), attrs: 'data-act="del"', tone: "danger" }], { label: t("common.more") }) : "";
  const bar = formBar("dialog", [{ role: "cancel", label: t("common.cancel"), attrs: 'data-act="close"' }, { role: "save", label: t("common.save"), attrs: 'type="submit"' }]);
  const dlg = show(`<form class="sheet-form"><div class="sheet-head"><h2>${esc(title)}</h2>${menu}</div>
    <div class="grid">${fields.map((f) => field(f, values)).join("")}</div><p class="form-err" role="alert" hidden></p>${bar}</form>`);
  const form = dlg.querySelector("form"), err = form.querySelector(".form-err");
  form.addEventListener("click", (e) => {
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (act === "close") dlg.close();
    if (act === "del") openConfirm({ title: t("common.confirmDelete", { name: deleteName }), message: t("common.confirmDeleteMsg"), okLabel: t("common.delete"), onOk: onDelete });
  });
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    err.hidden = true;
    try { await onSave(readForm(form, fields)); dlg.close(); }
    catch (ex) { err.textContent = t("err.generic", { msg: ex.message }); err.hidden = false; }
  });
  form.querySelector("input,select,textarea")?.focus();
}

/** Destructive-action confirmation, in the same dialog (no browser confirm()). */
export function openConfirm({ title, message, okLabel, onOk }) {
  const bar = formBar("dialog", [{ role: "cancel", label: t("common.cancel"), attrs: 'data-act="close"' }, { role: "save", label: okLabel, attrs: 'data-act="ok" data-tone="danger-solid"' }]);
  const dlg = show(`<div class="sheet-form"><h2>${esc(title)}</h2><p>${esc(message)}</p><p class="form-err" role="alert" hidden></p>${bar}</div>`);
  const err = dlg.querySelector(".form-err");
  dlg.querySelector(".sheet-form").addEventListener("click", async (e) => {
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (act === "close") dlg.close();
    if (act !== "ok") return;
    try { await onOk(); dlg.close(); } catch (ex) { err.textContent = t("err.generic", { msg: ex.message }); err.hidden = false; }
  });
}
