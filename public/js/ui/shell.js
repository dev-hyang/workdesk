// App chrome. Laptop (900–1199px): top bar with the three main menus; wide (≥1200px): sidebar (ui/sideNav.js) + top-bar search. Phone: slim top bar + bottom tab bar (Today · Links · Integrations).
// Top-right on both: language switch + the 我的 button, which opens Profile / Settings / Release notes / Sign out.
// Integrations pages also get a sub-tab strip (Clients · Vendors · Vaults · Settings).
import { esc } from "../core/util.js";
import { t, getLang, setLang } from "../core/i18n.js";
import { MODE } from "../core/mode.js";
import { isUnlocked, lock } from "../core/vault.js";
import { INT_TABS, subTab } from "../core/route.js";
import { APP_VERSION } from "../core/version.js";
import { mainItems, ICONS, SUB_HREF } from "../core/navItems.js";
import { featuresOf } from "../core/features.js";
import { data } from "../core/state.js";
import { renderSide } from "./sideNav.js";
import { isReadOnly, currentOf } from "../core/workspace.js";
import { topSearchHtml } from "./topSearch.js";
import { workspaceMenuHtml } from "./workspaceMenu.js";

const ME_ITEMS = [["profile", "👤", "me.profile"], ["employers", "🏢", "me.employers"], ["settings", "⚙️", "me.settings"], ["releases", "📝", "me.releases"], ...(MODE === "local" ? [["cloud", "☁️", "cloud.title", "#/cloud"]] : []), ["sites", "🔗", "me.sites"]];

const cur = (on) => (on ? ' aria-current="page"' : "");

/** A real switch (role="switch"): off = English, on = 中文. */
const langSwitch = () => `<button type="button" class="lang-switch" role="switch" aria-checked="${getLang() === "zh"}" data-act="lang" aria-label="${esc(t("menu.language"))}" title="${esc(t("menu.language"))}"><span>EN</span><span>中</span></button>`;

/** The vault lock lives in the 我的 menu: shows the state, and (when unlocked) locks it right away. */
function lockItem() {
  const open = isUnlocked();
  return `<button type="button" role="menuitem" class="ui-opt" data-act="lock"${open ? "" : " disabled"}><span aria-hidden="true">${open ? "🔓" : "🔒"}</span><span>${esc(t(open ? "vault.menuOpen" : "vault.menuLocked"))}</span></button>`;
}

function meMenu(route) {
  const item = ([k, icon, key, href]) => `<a role="menuitem" class="ui-opt" href="${href || `#/me/${k}`}"${cur(route.name === (href ? k : `me-${k}`))}><span aria-hidden="true">${icon}</span>${esc(t(key))}</a>`;
  const out = MODE === "cloud" ? `<button type="button" role="menuitem" class="ui-opt" data-act="signout"><span aria-hidden="true">🚪</span>${esc(t("auth.signOut"))}</button>` : "";
  return `<div class="me-wrap"><button type="button" class="ui-btn me-btn" data-act="me" aria-haspopup="menu" aria-expanded="false"${cur(route.section === "me")}><span aria-hidden="true">👤</span><span class="me-label">${esc(t("me.title"))}</span></button>
    <div class="me-pop" role="menu" hidden>${ME_ITEMS.map(item).join("")}${lockItem()}${out}</div></div>`;
}

function topHtml(route) {
  const links = mainItems(featuresOf(data), MODE).map(([k, href, key]) => `<a href="${href}"${cur(route.section === k)}>${esc(t(key))}</a>`).join("");
  return `<a class="brand" href="#/">🗂️ <span class="brand-name">${esc(t("app.title"))}</span> <small class="ver" title="${esc(t("rel.version"))}">v${esc(APP_VERSION)}</small></a>
    <nav class="nav desk-only" aria-label="Main">${links}</nav>
    ${topSearchHtml()}
    <div class="top-tools">${workspaceMenuHtml()}${langSwitch()}${meMenu(route)}</div>`;
}

function tabsHtml(route) {
  return mainItems(featuresOf(data), MODE).map(([k, href, key]) => `<a class="tab" href="${href}"${cur(route.section === k)}><span aria-hidden="true">${ICONS[k]}</span><small>${esc(t(key))}</small></a>`).join("");
}

function subnavHtml(route, party) {
  if (route.section !== "integrations") return "";
  const on = subTab(route, party);
  return `<nav class="subnav" aria-label="${esc(t("nav.integrations"))}">${INT_TABS.map((k) => `<a href="${SUB_HREF[k]}"${cur(on === k)}>${esc(t(`int.${k}`))}</a>`).join("")}</nav>`;
}

/** Repaint top bar, bottom tabs and sub-nav for the current route. */
export function renderChrome(route, party) {
  document.title = t("app.title");
  document.getElementById("top").innerHTML = topHtml(route);
  document.getElementById("tabbar").innerHTML = tabsHtml(route);
  document.getElementById("subnav").innerHTML = subnavHtml(route, party);
  renderSide(route, party);
  document.getElementById("ro").innerHTML = isReadOnly() ? `<p class="ro-note" role="status">🔒 ${esc(t("ws.banner", { name: currentOf(data)?.name || "" }))} <a href="#/me/employers">${esc(t("ws.title"))}</a></p>` : "";
}

function setPop(open) {
  const pop = document.querySelector(".me-pop"), btn = document.querySelector(".me-btn");
  if (!pop) return;
  pop.hidden = !open;
  btn.setAttribute("aria-expanded", String(open));
  if (open) pop.querySelector("a,button")?.focus();
}

/** Wire the language switch, the 我的 popover, sign-out and the lock button. */
export function initShell({ onLang }) {
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-act]");
    const popOpen = !document.querySelector(".me-pop")?.hidden;
    if (b?.dataset.act === "lock") lock();
    if (b?.dataset.act === "lang") { setLang(getLang() === "zh" ? "en" : "zh"); onLang(); return; }
    if (b?.dataset.act === "me") return setPop(!popOpen);
    if (b?.dataset.act === "signout") { await (await import("../cloud/client.js")).getCloud().then((c) => c.signOut()); location.reload(); return; }
    if (popOpen) setPop(false);   // a click anywhere else, or on a menu link, closes it
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !document.querySelector(".me-pop")?.hidden) { setPop(false); document.querySelector(".me-btn")?.focus(); }
  });
}
