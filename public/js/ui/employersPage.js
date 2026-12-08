// 我的 › Employers: every employer, which one is current, switch / rename / mark as ended (past employers are kept, never deleted).
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data } from "../core/state.js";
import { badge, btn } from "./detailParts.js";
import { employerForm } from "./employerForms.js";
import { goToWorkspace } from "./workspaceMenu.js";
import { fabHtml } from "./fab.js";
import { doExport, askErase } from "./employerEnded.js";

const row = (w) => `<li class="card item"><div class="cred-head"><span class="item-title"><strong>${esc(w.name)}</strong>${badge(w.status === "ended" ? "neutral" : "ok", t(w.status === "ended" ? "ws.ended" : "ws.active"), 'data-size="sm"')}${w.id === data.current ? badge("accent", t("ws.current"), 'data-size="sm"') : ""}</span>
  <span class="acts">${w.id === data.current ? "" : btn("ws-go", t("ws.switch"), `data-id="${esc(w.id)}"`)}${w.status === "ended" ? btn("ws-export", t("ws.export"), `data-id="${esc(w.id)}"`, "ghost") + btn("ws-erase", t("ws.erase"), `data-id="${esc(w.id)}"`, "ghost") : ""}${btn("ws-edit", t("common.edit"), `data-id="${esc(w.id)}"`, "ghost")}</span></div></li>`;

export function renderEmployers(root) {
  root.innerHTML = `<div class="page-head"><h1>${esc(t("ws.title"))}</h1><button type="button" class="ui-btn hide-phone" data-tone="primary" data-act="ws-add">+ ${esc(t("ws.new"))}</button></div>
    <p class="muted">${esc(t("ws.intro"))}</p><ul class="items">${data.workspace.map(row).join("")}</ul>
    ${fabHtml("ws-add", t("ws.new"))}`;
  root.onclick = (e) => {
    const b = e.target.closest("[data-act]");
    if (!b) return;
    const w = data.workspace.find((x) => x.id === b.dataset.id);
    if (b.dataset.act === "ws-add") employerForm();
    if (b.dataset.act === "ws-edit") employerForm(w);
    if (b.dataset.act === "ws-go") goToWorkspace(w.id);
    if (b.dataset.act === "ws-export") doExport(w);
    if (b.dataset.act === "ws-erase") askErase(w);
  };
}
