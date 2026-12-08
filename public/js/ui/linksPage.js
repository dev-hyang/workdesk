// Quick Links (now "Portals") page: search, group filter, sort; links shown by group as row cards.
import { track } from "../core/track.js";
import { t, getLang } from "../core/i18n.js";
import { data } from "../core/state.js";
import { linksState } from "../core/linksState.js";
import { filterLinks } from "../core/linkFilter.js";
import { NO_GROUP, filterGroupOptions, groupLabelOf, groupParentIdOf } from "../core/linkGroups.js";
import { linksHeadHtml, linksBodyHtml, mostUsedHtml, bindLinksCard } from "./links.js";
import { filterBarHtml, syncFilterBar } from "./filterBar.js";
import { fabHtml } from "./fab.js";
import { linksStatsHtml } from "./linksStats.js";

const state = linksState;   // module-level so filters survive re-renders after saving

const lang = () => (getLang() === "zh" ? "zh" : "en");

function fields() {
  const group = [...filterGroupOptions(data.link_group, data.quick_link, lang()), ...(data.quick_link.some((l) => !l.group_id && !l.group_name) ? [{ v: NO_GROUP, l: t("links.other") }] : [])];
  return [
    { name: "group", label: t("links.group"), options: group },
    { name: "sort", label: t("links.sort"), noAll: true, options: [{ v: "new", l: t("links.sortNew") }, { v: "old", l: t("links.sortOld") }, { v: "name", l: t("links.sortName") }] },
  ];
}

export function renderLinksPage(root) {
  root.innerHTML = `<div id="lp">${linksHeadHtml()}<section class="card" id="lstats"></section><section class="card" id="lused" hidden></section>${filterBarHtml({ placeholder: t("links.search"), values: state, fields: fields() })}<div id="linksBody"></div>${fabHtml("add-link", t("links.add"))}</div>`;
  const page = root.querySelector("#lp"), body = root.querySelector("#linksBody");
  const paint = () => {
    body.innerHTML = linksBodyHtml(filterLinks(data.quick_link.map((l) => ({ ...l, group_label: groupLabelOf(l, data.link_group, lang()), group_parent: groupParentIdOf(l, data.link_group) })), state));
    const used = root.querySelector("#lused");
    used.innerHTML = mostUsedHtml(data.quick_link);
    used.hidden = !used.innerHTML;
    window.dispatchEvent(new Event("links-filter"));   // the sidebar highlights the chosen group
    syncFilterBar(root, state, fields());
    const stats = root.querySelector("#lstats");
    stats.innerHTML = linksStatsHtml(data.quick_link, data.link_group, lang(), state.group);
    stats.hidden = !stats.innerHTML;
  };
  paint();
  bindLinksCard(page);   // `page` is new on every render, so its listener never piles up
  // Assign (not addEventListener): `root` is reused by every page, so listeners would pile up and over-count.
  root.oninput = (e) => { if (e.target.dataset.f === "q") { state.q = e.target.value; paint(); } };
  root.onchange = (e) => { const f = e.target.dataset.f; if (f && f !== "q") { state[f] = e.target.value; paint(); } };
  const onLink = (e) => { const id = e.target.closest("[data-link]")?.dataset.link; if (id) track("link", id); };
  root.onclick = (e) => {
    onLink(e);
    const tile = e.target.closest("[data-act=stat-group]");
    if (!tile) return;
    state.group = state.group === tile.dataset.group ? "" : tile.dataset.group;   // a second tap on the same tile clears it
    paint();
    root.querySelector(".fbar").scrollIntoView({ behavior: "smooth", block: "start" });   // jump down to the filters and the filtered list
  };
  root.onauxclick = onLink;
}
