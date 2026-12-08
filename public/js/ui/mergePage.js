// Portals › Merge my accounts (#/links/merge): fold the logins of "My accounts" into the portals of the same site.
// Shows what would happen first; only the ticked rows are written, and nothing is deleted (the old accounts stay in the Vaults until you retire them).
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data } from "../core/state.js";
import { saveRow } from "../core/api.js";
import { uuid } from "../core/util.js";
import { mergePlan, mergeBody } from "../core/accountMerge.js";
import { changed } from "./linkForms.js";
import { badge } from "./detailParts.js";

const TONE = { attach: "ok", new: "neutral", done: "neutral", conflict: "warn" };
const envLabel = (item) => (item.env ? t(`env.${item.env}`) : "");
const live = (r) => r.status === "attach" || r.status === "new";

function rowHtml(r, i) {
  const target = r.status === "new" ? t("merge.new") : esc(r.link.title);
  const box = live(r) ? `<input type="checkbox" data-merge="${i}" checked aria-label="${esc(r.item.label)}">` : `<span class="merge-off" aria-hidden="true"></span>`;
  return `<li class="card merge-row"><label class="merge-pick">${box}<span class="merge-main"><strong>${esc(r.item.label)}</strong><small class="muted">${esc(r.item.username || "")} · ${esc(r.item.url)}</small></span></label>
    <span class="merge-to"><span aria-hidden="true">→</span> ${target} ${badge(TONE[r.status], t(`merge.s.${r.status}`), 'data-size="sm"')}</span></li>`;
}

export function renderMergePage(root) {
  const { rows, noUrl } = mergePlan(data.vault_item, data.quick_link);
  const back = `<a class="ui-btn" data-tone="ghost" href="#/links" aria-label="${esc(t("common.back"))}">‹ <span>${esc(t("common.back"))}</span></a>`;
  const n = rows.filter(live).length;
  const body = rows.length ? `<ul class="merge-list">${rows.map(rowHtml).join("")}</ul>` : `<div class="empty"><strong>${esc(t("merge.none"))}</strong></div>`;
  root.innerHTML = `<div class="page-head"><div class="back-title">${back}<h1>${esc(t("merge.title"))}</h1></div></div>
    <p class="muted">${esc(t("merge.intro"))}</p>${noUrl ? `<p class="muted">${esc(t("merge.noUrl", { n: noUrl }))}</p>` : ""}${body}
    ${n ? `<div class="merge-bar"><button type="button" class="ui-btn" data-tone="primary" data-act="merge-apply" id="mergeBtn">${esc(t("merge.apply"))} (${n})</button></div>` : ""}`;
  root.onchange = (e) => { if (e.target.dataset.merge != null) root.querySelector("#mergeBtn").textContent = `${t("merge.apply")} (${root.querySelectorAll("[data-merge]:checked").length})`; };
  root.onclick = async (e) => {
    if (!e.target.closest("[data-act=merge-apply]")) return;
    const picked = [...root.querySelectorAll("[data-merge]:checked")].map((c) => rows[+c.dataset.merge]);
    for (const r of picked) await saveRow("quick_link", r.link?.id || uuid(), mergeBody(r, envLabel(r.item)));
    await changed("merge.saved");
  };
}
