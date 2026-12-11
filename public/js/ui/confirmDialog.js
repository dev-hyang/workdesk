// Destructive-action confirmation, in a dialog (no browser confirm()).
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { formBar } from "../../shared/ui-form.js";

// Clear the dialog on close so nothing lingers in the DOM.
if (typeof document !== "undefined") document.addEventListener("close", (e) => { if (e.target.id === "sheet") e.target.innerHTML = ""; }, true);

/** expect: the text the user must type before the (dangerous) OK button works, for the irreversible ones. tone: "primary" for an undoable action. */
export function openConfirm({ title, message, okLabel, onOk, expect = "", tone = "danger-solid" }) {
  const bar = formBar("dialog", [{ role: "cancel", label: t("common.cancel"), attrs: 'data-act="close"' }, { role: "save", label: okLabel, attrs: `data-act="ok" data-tone="${tone}"` }]);
  const dlg = document.getElementById("sheet");
  dlg.innerHTML = `<div class="sheet-form"><h2>${esc(title)}</h2><p>${esc(message)}</p>${expect ? `<input class="q big" data-expect autocomplete="off" aria-label="${esc(t("ws.eraseType"))}" placeholder="${esc(expect)}">` : ""}<p class="form-err" role="alert" hidden></p>${bar}</div>`;
  if (!dlg.open) dlg.showModal();
  const err = dlg.querySelector(".form-err");
  const ok = dlg.querySelector("[data-act=ok]"), typed = dlg.querySelector("[data-expect]");
  if (typed) { ok.disabled = true; typed.oninput = () => { ok.disabled = typed.value.trim() !== expect; }; }
  dlg.querySelector(".sheet-form").addEventListener("click", async (e) => {
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (act === "close") dlg.close();
    if (act !== "ok") return;
    try { await onOk(); dlg.close(); } catch (ex) { err.textContent = t("err.generic", { msg: ex.message }); err.hidden = false; }
  });
}
