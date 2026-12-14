// Portals › Merge my accounts (#/links/merge): fold the old "My accounts" logins into the portals of the same site.
// Shows what would happen first; only the ticked rows are written. Old accounts that already live on a portal can then be deleted
// (after a confirmation that lists them); the ones that could not be merged stay here, editable, so nothing is ever stranded.
import { esc, uuid } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data } from "../core/state.js";
import { saveRow, deleteRow } from "../core/api.js";
import { mergePlan, mergeBody } from "../core/accountMerge.js";
import { changed } from "./linkForms.js";
import { itemForm } from "./itemForms.js";
import { openConfirm } from "./confirmDialog.js";
import { badge } from "./detailParts.js";

const TONE = { attach: "ok", new: "neutral", done: "neutral", conflict: "warn" };
const envLabel = (item) => (item.env ? t(`env.${item.env}`) : "");
const live = (r) => r.status === "attach" || r.status === "new";

function rowHtml(r, i) {
  const target = r.status === "new" ? t("merge.new") : esc(r.link.title);
  const box = live(r) ? `<input type="checkbox" data-merge="${i}" checked aria-label="${esc(r.item.label)}">` : `<span class="merge-off" aria-hidden="true"></span>`;
  const edit = r.status === "conflict" ? `<button type="button" class="ui-btn" data-size="sm" data-tone="ghost" data-act="merge-edit" data-id="${esc(r.item.id)}">${esc(t("merge.edit"))}</button>` : "";
  return `<li class="card merge-row"><label class="merge-pick">${box}<span class="merge-main"><strong>${esc(r.item.label)}</strong><small class="muted">${esc(r.item.username || "")} · ${esc(r.item.url)}</small></span></label>
    <span class="merge-to"><span aria-hidden="true">→</span> ${target} ${badge(TONE[r.status], t(`merge.s.${r.status}`), 'data-size="sm"')} ${edit}</span></li>`;
}

const leftHtml = (it) => `<li class="card merge-row"><span class="merge-main"><strong>${esc(it.label)}</strong><small class="muted">${esc(it.username || "")}</small></span>
  <span class="merge-to">${badge("warn", t("merge.leftNoUrl"), 'data-size="sm"')} <button type="button" class="ui-btn" data-size="sm" data-tone="ghost" data-act="merge-edit" data-id="${esc(it.id)}">${esc(t("merge.edit"))}</button>
  <button type="button" class="ui-btn" data-size="sm" data-act="merge-host" data-id="${esc(it.id)}">${esc(t("merge.toHost"))}</button></span></li>`;

function deleteBox(done) {
  if (!done.length) return "";
  return `<section class="card merge-del"><h3>${esc(t("merge.delTitle"))} (${done.length})</h3><p class="muted">${esc(t("merge.delHint"))}</p>
    <p>${done.map((r) => esc(r.item.label)).join(", ")}</p><button type="button" class="ui-btn" data-tone="danger" data-act="merge-delete">${esc(t("merge.delBtn"))}</button></section>`;
}

export function renderMergePage(root) {
  const { rows, noUrlItems } = mergePlan(data.vault_item, data.quick_link);
  const back = `<a class="ui-btn" data-tone="ghost" href="#/links" aria-label="${esc(t("common.back"))}">‹ <span>${esc(t("common.back"))}</span></a>`;
  const todo = rows.filter((r) => r.status !== "done"), done = rows.filter((r) => r.status === "done"), n = rows.filter(live).length;
  const list = todo.length ? `<ul class="merge-list">${todo.map((r) => rowHtml(r, rows.indexOf(r))).join("")}</ul>` : (done.length || noUrlItems.length ? "" : `<div class="empty"><strong>${esc(t("merge.none"))}</strong></div>`);
  const left = noUrlItems.length ? `<h3 class="merge-h">${esc(t("merge.left"))}</h3><ul class="merge-list">${noUrlItems.map(leftHtml).join("")}</ul>` : "";
  root.innerHTML = `<div class="page-head"><div class="back-title">${back}<h1>${esc(t("merge.title"))}</h1></div></div>
    <p class="muted">${esc(t("merge.intro"))}</p>${list}
    ${n ? `<div class="merge-bar"><button type="button" class="ui-btn" data-tone="primary" data-act="merge-apply" id="mergeBtn">${esc(t("merge.apply"))} (${n})</button></div>` : ""}${deleteBox(done)}${left}`;
  root.onchange = (e) => { if (e.target.dataset.merge != null) root.querySelector("#mergeBtn").textContent = `${t("merge.apply")} (${root.querySelectorAll("[data-merge]:checked").length})`; };
  root.onclick = (e) => onClick(e, root, rows, done);
}

async function onClick(e, root, rows, done) {
  const act = e.target.closest("[data-act]")?.dataset.act;
  if (act === "merge-edit") return itemForm("account", data.vault_item.find((x) => x.id === e.target.closest("[data-id]").dataset.id));
  if (act === "merge-host") {   // an account without a web address is a machine / system: same row, same encrypted secret, new kind
    const it = data.vault_item.find((x) => x.id === e.target.closest("[data-id]").dataset.id);
    if (it) { await saveRow("vault_item", it.id, { ...it, kind: "host" }); await changed("merge.toHostDone"); }
    return;
  }
  if (act === "merge-delete") {
    return openConfirm({ title: t("merge.delTitle"), message: `${t("merge.delHint")}\n${done.map((r) => r.item.label).join(", ")}`, okLabel: t("merge.delBtn"),
      onOk: async () => { for (const r of done) await deleteRow("vault_item", r.item.id); await changed("merge.delDone"); } });
  }
  if (act !== "merge-apply") return;
  const picked = [...root.querySelectorAll("[data-merge]:checked")].map((c) => rows[+c.dataset.merge]);
  for (const r of picked) await saveRow("quick_link", r.link?.id || uuid(), mergeBody(r, envLabel(r.item)));
  await changed("merge.saved");
}
