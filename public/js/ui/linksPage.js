// Quick Links (now "Portals") page: search, group filter, sort; links shown by group as row cards.
import { track } from "../core/track.js";
import { t, getLang } from "../core/i18n.js";
import { esc } from "../core/util.js";
import { data } from "../core/state.js";
import { linksState } from "../core/linksState.js";
import { filterLinks, archivedMatches } from "../core/linkFilter.js";
import { inUse, archivedOf } from "../core/linkArchive.js";
import { NO_GROUP, filterGroupOptions, groupLabelOf, groupParentIdOf } from "../core/linkGroups.js";
import { linksHeadHtml, linksActsHtml, mostUsedHtml, bindLinksCard } from "./links.js";
import { linksBodyHtml, setFolded, showAllOf } from "./linkSections.js";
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
    ...archField(),
  ];
}

/** In use / Archived: offered only once something is archived (a view switch, not a filter, so it never counts as one). */
function archField() {
  const n = archivedOf(data.quick_link).length;
  if (!n && !state.arch) return [];
  return [{ name: "arch", label: t("links.show"), noAll: true, options: [{ v: "", l: `${t("links.inUse")} (${inUse(data.quick_link).length})` }, { v: "archived", l: `${t("links.archived")} (${n})` }] }];
}

/** Above the list: the archived view says what it is; the in-use view says when the search also hits archived portals. */
function noteHtml() {
  const btn = (v, label) => `<button type="button" class="ui-btn" data-size="sm" data-tone="soft" data-act="arch-view" data-v="${v}">${esc(label)}</button>`;
  if (state.arch === "archived") return `<p class="arch-note" role="status"><span>${esc(t("links.archivedView"))}</span>${btn("", t("links.backInUse"))}</p>`;
  const n = archivedMatches(data.quick_link, state);
  return n ? `<p class="arch-note"><span>${esc(t("links.archivedHint", { n }))}</span>${btn("archived", t("links.showArchived"))}</p>` : "";
}

const WIDE = typeof matchMedia === "function" ? matchMedia("(min-width:900px)") : { matches: false };
let toolsObs = null;
/** The sticky toolbar's height as --ltools-h, so group headings and scroll targets stop right under it. */
function watchToolbar(page) {
  toolsObs?.disconnect();
  const tools = page.querySelector(".ltools");
  toolsObs = new ResizeObserver(() => page.style.setProperty("--ltools-h", `${tools.offsetHeight}px`));
  toolsObs.observe(tools);
}

/** Fold / open a group, or show the rest of it; keeps keyboard focus on the same control after repainting. */
function onGroupClick(e, root, paint) {
  const b = e.target.closest("[data-act=grp-fold],[data-act=grp-more]");
  if (!b) return false;
  const key = b.dataset.key;
  if (b.dataset.act === "grp-fold") setFolded(key, b.getAttribute("aria-expanded") === "true"); else showAllOf(key);
  paint();
  root.querySelector(`[data-act=grp-fold][data-key="${CSS.escape(key)}"]`)?.focus();
  return true;
}

export function renderLinksPage(root) {
  root.innerHTML = `<div id="lp">${linksHeadHtml()}<section class="card" id="lstats"></section><section class="card" id="lused" hidden></section><div class="ltools">${filterBarHtml({ placeholder: t("links.search"), values: state, fields: fields() })}<span class="ltools-acts">${linksActsHtml()}</span></div><div id="archNote"></div><div id="linksBody"></div>${fabHtml("add-link", t("links.add"))}</div>`;
  const page = root.querySelector("#lp"), body = root.querySelector("#linksBody");
  const paint = () => {
    body.innerHTML = linksBodyHtml(filterLinks(data.quick_link.map((l) => ({ ...l, group_label: groupLabelOf(l, data.link_group, lang()), group_parent: groupParentIdOf(l, data.link_group) })), state), !!(state.q || state.group || state.arch));
    const arch = state.arch === "archived", live = inUse(data.quick_link);
    root.querySelector("#archNote").innerHTML = noteHtml();
    const used = root.querySelector("#lused");
    used.innerHTML = arch ? "" : mostUsedHtml(live);
    used.hidden = !used.innerHTML;
    window.dispatchEvent(new Event("links-filter"));   // the sidebar highlights the chosen group
    syncFilterBar(root, state, fields());
    const stats = root.querySelector("#lstats");
    stats.innerHTML = arch ? "" : linksStatsHtml(live, data.link_group, lang(), state.group);
    stats.hidden = !stats.innerHTML;
  };
  paint();
  watchToolbar(page);
  bindLinksCard(page);   // `page` is new on every render, so its listener never piles up
  // Assign (not addEventListener): `root` is reused by every page, so listeners would pile up and over-count.
  root.oninput = (e) => { if (e.target.dataset.f === "q") { state.q = e.target.value; paint(); } };
  root.onchange = (e) => { const f = e.target.dataset.f; if (f && f !== "q") { state[f] = e.target.value; paint(); } };
  const onLink = (e) => { const id = e.target.closest("[data-link]")?.dataset.link; if (id) track("link", id); };
  root.onclick = (e) => {
    onLink(e);
    if (onGroupClick(e, root, paint)) return;
    const view = e.target.closest("[data-act=arch-view]");
    if (view) { state.arch = view.dataset.v; renderLinksPage(root); return; }   // the dropdown's counts change too: render the page again
    const tile = e.target.closest("[data-act=stat-group]");
    if (!tile) return;
    state.group = state.group === tile.dataset.group ? "" : tile.dataset.group;   // a second tap on the same tile clears it
    paint();
    root.querySelector(WIDE.matches ? "#archNote" : ".fbar").scrollIntoView({ behavior: "smooth", block: "start" });   // jump to the filtered list (wide: the filters already stick on top)
  };
  root.onauxclick = onLink;
}
