// Quick Links page: search, group filter, sort; links shown by group with add / import / edit.
import { track } from "../core/track.js";
import { t, getLang } from "../core/i18n.js";
import { data } from "../core/state.js";
import { filterLinks } from "../core/linkFilter.js";
import { NO_GROUP, filterGroupOptions, groupLabelOf } from "../core/linkGroups.js";
import { linksHeadHtml, linksBodyHtml, bindLinksCard } from "./links.js";
import { filterBarHtml, syncFilterBar } from "./filterBar.js";
import { fabHtml } from "./fab.js";

// Module-level so edit mode and filters survive re-renders after saving.
const state = { edit: false, q: "", group: "", sort: "new" };

const lang = () => (getLang() === "zh" ? "zh" : "en");

function fields() {
  const group = [...filterGroupOptions(data.link_group, data.quick_link, lang()), ...(data.quick_link.some((l) => !l.group_id && !l.group_name) ? [{ v: NO_GROUP, l: t("links.other") }] : [])];
  return [
    { name: "group", label: t("links.group"), options: group },
    { name: "sort", label: t("links.sort"), noAll: true, options: [{ v: "new", l: t("links.sortNew") }, { v: "old", l: t("links.sortOld") }, { v: "name", l: t("links.sortName") }] },
  ];
}

export function renderLinksPage(root) {
  root.innerHTML = `<div id="lp">${linksHeadHtml(state.edit)}${filterBarHtml({ placeholder: t("links.search"), values: state, fields: fields() })}<div id="linksBody"></div>${fabHtml("add-link", t("links.add"))}</div>`;
  const page = root.querySelector("#lp"), body = root.querySelector("#linksBody");
  const paint = () => {
    const filtering = !!(state.q.trim() || state.group);
    body.innerHTML = linksBodyHtml(state.edit, filterLinks(data.quick_link.map((l) => ({ ...l, group_label: groupLabelOf(l, data.link_group, lang()) })), state), filtering);
    syncFilterBar(root, state, fields());
  };
  paint();
  const repaint = () => { root.querySelector(".page-head").outerHTML = linksHeadHtml(state.edit); paint(); };
  bindLinksCard(page, state, repaint);   // `page` is new on every render, so its listener never piles up
  // Assign (not addEventListener): `root` is reused by every page, so listeners would pile up and over-count.
  root.oninput = (e) => { if (e.target.dataset.f === "q") { state.q = e.target.value; paint(); } };
  root.onchange = (e) => { const f = e.target.dataset.f; if (f && f !== "q") { state[f] = e.target.value; paint(); } };
  const onLink = (e) => { const id = e.target.closest("[data-link]")?.dataset.link; if (id) track("link", id); };
  root.onclick = onLink;
  root.onauxclick = onLink;
}
