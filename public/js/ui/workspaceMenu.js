// Top-bar employer switcher (this computer only): the current employer, a menu to switch, add one, or manage them.
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { MODE } from "../core/mode.js";
import { data, switchWorkspace } from "../core/state.js";
import { employerForm } from "./employerForms.js";

const opt = (w) => `<button type="button" role="menuitem" class="ui-opt" data-act="ws-pick" data-id="${esc(w.id)}"${w.id === data.current ? ' aria-current="true"' : ""}><span aria-hidden="true">${w.id === data.current ? "✓" : "&nbsp;"}</span><span class="ws-item">${esc(w.name)}</span></button>`;

export function workspaceMenuHtml() {
  if (MODE !== "local" || !data.workspace.length) return "";
  const cur = data.workspace.find((w) => w.id === data.current), past = data.workspace.filter((w) => w.status === "ended");
  const pastHtml = past.length ? `<small class="ws-h">${esc(t("ws.past"))}</small>${past.map(opt).join("")}` : "";
  return `<div class="me-wrap ws-wrap"><button type="button" class="ui-btn ws-btn" data-act="ws" aria-haspopup="menu" aria-expanded="false" title="${esc(t("ws.menu"))}"><span aria-hidden="true">🏢</span><span class="ws-name">${esc(cur?.name || "")}</span><span aria-hidden="true">▾</span></button>
    <div class="ws-pop" role="menu" hidden>${data.workspace.filter((w) => w.status !== "ended").map(opt).join("")}${pastHtml}
    <button type="button" role="menuitem" class="ui-opt" data-act="ws-new"><span aria-hidden="true">＋</span>${esc(t("ws.new"))}</button>
    <a role="menuitem" class="ui-opt" href="#/me/employers"><span aria-hidden="true">⚙️</span>${esc(t("ws.manage"))}</a></div></div>`;
}

const setOpen = (open) => {
  const pop = document.querySelector(".ws-pop"), btn = document.querySelector(".ws-btn");
  if (!pop) return;
  pop.hidden = !open;
  btn.setAttribute("aria-expanded", String(open));
  if (open) pop.querySelector("button,a")?.focus();
};

/** Switch to an employer and land on Today (its own data, links and menus). */
export async function goToWorkspace(id) {
  await switchWorkspace(id);
  if (location.hash && location.hash !== "#/") location.hash = "#/"; else window.dispatchEvent(new Event("data-changed"));
}

export function initWorkspaceMenu() {
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-act^=ws]");
    const open = document.querySelector(".ws-pop") && !document.querySelector(".ws-pop").hidden;
    if (b?.dataset.act === "ws") return setOpen(!open);
    if (open) setOpen(false);
    if (b?.dataset.act === "ws-pick") goToWorkspace(b.dataset.id);
    if (b?.dataset.act === "ws-new") employerForm();
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && document.querySelector(".ws-pop") && !document.querySelector(".ws-pop").hidden) { setOpen(false); document.querySelector(".ws-btn")?.focus(); } });
}
