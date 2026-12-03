// Integration › Links tab: every doc and link of the integration, searchable, filterable by step / type, sortable.
import { esc, safeHref } from "../core/util.js";
import { t } from "../core/i18n.js";
import { filterLinkItems, STEP_FILTER, LINK_TYPES } from "../core/items.js";
import { filterBarHtml, syncFilterBar } from "./filterBar.js";
import { openItemForm } from "./stepItemForm.js";
import { fabHtml } from "./fab.js";

const ICON = { jira: "🎫", confluence: "📘", api: "🔌", repo: "🧩", other: "🔗" };
const state = { q: "", step: "", type: "", sort: "new" };   // kept while you move between integrations

const fields = () => [
  { name: "step", label: t("item.step"), options: STEP_FILTER.map((v) => ({ v, l: v === "none" ? t("item.noStep") : t(`step.${v}`) })) },
  { name: "type", label: t("item.linkType"), options: LINK_TYPES.map((v) => ({ v, l: t(`ltype.${v}`) })) },
  { name: "sort", label: t("links.sort"), noAll: true, options: [{ v: "new", l: t("links.sortNew") }, { v: "old", l: t("links.sortOld") }, { v: "name", l: t("links.sortName") }] },
];

function rowHtml(i) {
  const href = safeHref(i.url), title = href ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(i.title)}</a>` : esc(i.title);
  const tags = [i.step && t(`step.${i.step}`), i.link_type && t(`ltype.${i.link_type}`), (i.created_at || "").slice(0, 10)].filter(Boolean).map(esc).join(" · ");
  return `<li class="ui-row ilink" data-variant="card"><span class="ilink-icon" aria-hidden="true">${ICON[i.link_type] || ICON.other}</span>
    <span class="ilink-main"><strong>${title}</strong><small>${esc(i.url || "")}</small><small>${tags}</small></span>
    <button type="button" class="ui-btn" data-tone="ghost" data-act="edit-link-item" data-id="${esc(i.id)}" aria-label="${esc(t("common.edit"))}: ${esc(i.title)}">✎</button></li>`;
}

/** Fills `box` (a fresh element of the page) with the tab and wires it. */
export function renderLinksTab(box, integration, items) {
  box.innerHTML = `<div class="card-head" style="margin:0 2px 8px"><span></span><button type="button" class="ui-btn hide-phone" data-size="sm" data-act="add-link-item">${esc(t("links.add"))}</button></div>
    ${filterBarHtml({ placeholder: t("ilinks.search"), values: state, fields: fields() })}<small id="ilcount" class="muted"></small><ul class="list ilinks" id="ilbody"></ul>${fabHtml("add-link-item", t("links.add"))}`;
  const paint = () => {
    const list = filterLinkItems(items, state), all = items.some((i) => ["doc", "link"].includes(i.kind));
    box.querySelector("#ilbody").innerHTML = list.map(rowHtml).join("") || `<li class="empty"><strong>${esc(t(all ? "links.noMatch" : "ilinks.none"))}</strong>${all ? "" : esc(t("ilinks.noneHint"))}</li>`;
    box.querySelector("#ilcount").textContent = t("list.count", { n: list.length });
    syncFilterBar(box, state, fields());
  };
  paint();
  box.oninput = (e) => { if (e.target.dataset.f === "q") { state.q = e.target.value; paint(); } };
  box.onchange = (e) => { const f = e.target.dataset.f; if (f && f !== "q") { state[f] = e.target.value; paint(); } };
  box.onclick = (e) => {
    const b = e.target.closest("[data-act]");
    if (b?.dataset.act === "add-link-item") openItemForm(integration, { kind: "link", askStep: true });
    if (b?.dataset.act === "edit-link-item") openItemForm(integration, { item: items.find((x) => x.id === b.dataset.id) });
  };
}
