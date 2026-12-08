// Wide-screen sidebar (≥1200px, CSS only shows it there): the main menus, the sub-pages of Integrations (Clients · Vendors · Settings),
// and a collapse button (state remembered). Phone keeps the bottom tabs, 900–1199px keeps the top bar.
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data } from "../core/state.js";
import { INT_TABS, subTab } from "../core/route.js";
import { mainItems, ICONS, SUB_HREF } from "../core/navItems.js";
import { featuresOf } from "../core/features.js";
import { MODE } from "../core/mode.js";
import { linksState } from "../core/linksState.js";

const KEY = "wd.side";
let last = null;   // [route, party] of the latest render, for the repaint after collapsing

const cur = (on) => (on ? ' aria-current="page"' : "");
const item = (href, label, on, extra = "", n = "") => `<li><a class="side-b" href="${href}"${cur(on)}${extra}><span class="side-lbl">${esc(label)}</span>${n === "" ? "" : `<span class="side-n">${n}</span>`}</a></li>`;

function integrationsTree(route, party) {
  const on = subTab(route, party);
  return INT_TABS.map((k) => item(SUB_HREF[k], t(`int.${k}`), on === k)).join("");
}

export function sideHtml(route, party) {
  const trees = { integrations: integrationsTree };
  const nav = mainItems(featuresOf(data), MODE).map(([k, href, key]) => {
    const here = route.section === k, tree = here && trees[k] ? `<ul class="side-tree">${trees[k](route, party)}</ul>` : "";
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
    const g = e.target.closest("[data-side-group]");
    if (!g || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    linksState.group = g.dataset.sideGroup; linksState.q = "";
    if (location.hash === "#/links") window.dispatchEvent(new Event("data-changed")); else location.hash = "#/links";
  });
}
