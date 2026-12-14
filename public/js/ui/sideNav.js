// Wide-screen sidebar (≥1200px, CSS only shows it there): the main menus, the sub-pages of Integrations (Clients · Vendors · Settings),
// and a collapse button (state remembered). Phone keeps the bottom tabs, 900–1199px keeps the top bar.
import { inUse, archivedOf } from "../core/linkArchive.js";
import { esc } from "../core/util.js";
import { t, getLang } from "../core/i18n.js";
import { data } from "../core/state.js";
import { INT_TABS, subTab } from "../core/route.js";
import { mainItems, ICONS, SUB_HREF } from "../core/navItems.js";
import { featuresOf } from "../core/features.js";
import { MODE } from "../core/mode.js";
import { linksState } from "../core/linksState.js";
import { sectionsOf, NO_GROUP } from "../core/linkGroups.js";
import { hueMap, hueAttr } from "../core/groupHue.js";
import { sectionCount } from "./linksStats.js";
import { vaultPages, vaultPageOf } from "./vaultTabs.js";

const KEY = "wd.side";
let last = null;   // [route, party] of the latest render, for the repaint after collapsing

const cur = (on) => (on ? ' aria-current="page"' : "");
const item = (href, label, on, extra = "", n = "") => `<li><a class="side-b" href="${href}"${cur(on)}${extra}><span class="side-lbl">${esc(label)}</span>${n === "" ? "" : `<span class="side-n">${n}</span>`}</a></li>`;

function integrationsTree(route, party) {
  const on = subTab(route, party);
  return INT_TABS.map((k) => item(SUB_HREF[k], t(`int.${k}`), on === k)).join("");
}

/** Portals: All + each top-level group with its count (a click filters the page; this replaces the dashboard tiles on wide screens),
 *  then Archived (N) once something is archived (opens the archived view). */
function linksTree() {
  const arch = linksState.arch === "archived", on = arch ? null : linksState.group, lang = getLang() === "zh" ? "zh" : "en", hues = hueMap(data.link_group);
  const row = (key, label, n) => `<li><a class="side-b" href="#/links" data-side-group="${esc(key)}"${hueAttr(hues, key)}${cur(on === key)}><span class="side-lbl">${esc(label)}</span><span class="side-n">${n}</span></a></li>`;
  const links = inUse(data.quick_link), nArch = archivedOf(data.quick_link).length;   // archived portals count only in their own row
  const secs = sectionsOf(links, data.link_group, lang).map((s) => row(s.key || NO_GROUP, s.label || t("links.other"), sectionCount(s)));
  const archRow = nArch ? `<li class="side-arch"><a class="side-b" href="#/links" data-side-arch="1"${cur(arch)}><span class="side-lbl">${esc(t("links.archived"))}</span><span class="side-n">${nArch}</span></a></li>` : "";
  return links.length || nArch ? row("", t("links.dashAll"), links.length) + secs.join("") + archRow : "";
}

/** Vaults: client / vendor credentials, my DB connections, my machines & systems (whichever this employer has; one alone needs no tree). */
function vaultTree(route) {
  const pages = vaultPages(featuresOf(data)), on = vaultPageOf(route);
  return pages.length < 2 ? "" : pages.map(([k, href, key]) => item(href, t(key), on === k)).join("");
}

export function sideHtml(route, party) {
  const trees = { integrations: integrationsTree, links: linksTree, vault: vaultTree };
  const nav = mainItems(featuresOf(data), MODE).map(([k, href, key]) => {
    const here = route.section === k, inner = here && trees[k] ? trees[k](route, party) : "", tree = inner ? `<ul class="side-tree">${inner}</ul>` : "";
    return `<a class="side-a" href="${href}" title="${esc(t(key))}"${cur(here)}><span class="side-ico" aria-hidden="true">${ICONS[k]}</span><span class="side-lbl">${esc(t(key))}</span></a>${tree}`;
  }).join("");
  const collapsed = document.documentElement.dataset.side === "collapsed", label = t(collapsed ? "side.expand" : "side.collapse");
  return `<nav class="side-nav" aria-label="${esc(t("nav.menu"))}">${nav}</nav>
    <button type="button" class="side-toggle" data-act="side-toggle" aria-expanded="${!collapsed}" title="${esc(label)}" aria-label="${esc(label)}"><span class="side-ico" aria-hidden="true">${collapsed ? "»" : "«"}</span><span class="side-lbl">${esc(label)}</span></button>`;
}

export function renderSide(route, party) {
  last = [route, party];
  const host = document.getElementById("side");
  if (host) host.innerHTML = sideHtml(route, party);
}

/** Wire the collapse button and the Today "+n more" links (they open the Portals page filtered to a group); restore the remembered state. */
export function initSide() {
  window.addEventListener("links-filter", () => { if (last && last[0].section === "links") renderSide(...last); });
  if (localStorage.getItem(KEY) === "1") document.documentElement.dataset.side = "collapsed";
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-act=side-toggle]")) {
      const c = document.documentElement.dataset.side !== "collapsed";
      if (c) document.documentElement.dataset.side = "collapsed"; else delete document.documentElement.dataset.side;
      localStorage.setItem(KEY, c ? "1" : "0");
      if (last) renderSide(...last);
      document.querySelector("[data-act=side-toggle]")?.focus();
      return;
    }
    const g = e.target.closest("[data-side-group],[data-side-arch]");
    if (!g || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    linksState.q = "";
    if (g.dataset.sideArch) { linksState.group = ""; linksState.arch = "archived"; } else { linksState.group = g.dataset.sideGroup; linksState.arch = ""; }
    scrollTo({ top: 0 });   // the list starts right under the toolbar
    if (location.hash === "#/links") window.dispatchEvent(new Event("data-changed")); else location.hash = "#/links";
  });
}
