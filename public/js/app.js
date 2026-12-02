import { initI18n, t, getLang, setLang } from "./core/i18n.js";
import { MODE } from "./core/mode.js";
import { refresh } from "./core/state.js";
import { isUnlocked, lock, onLockChange } from "./core/vault.js";
import { track } from "./core/track.js";
import { esc } from "./core/util.js";
import { watchFormMenus } from "../shared/ui-form.js";
import { renderToday } from "./ui/today.js";
import { renderList } from "./ui/list.js";
import { renderItems } from "./ui/items.js";
import { renderDetail } from "./ui/detail.js";
import { renderCloudPage } from "./ui/cloudPage.js";
import { renderAuthPanel } from "./ui/authPanel.js";

const main = document.getElementById("main");
const top = document.getElementById("top");
const LOCAL_ONLY_ROUTES = { "/accounts": "accounts", "/cloud": "cloud" };   // personal accounts + sync live on this computer only

/** "#/" Today · "#/clients" · "#/p/<id>" client · local mode only: "#/accounts" personal accounts & DBs, "#/cloud" sync */
function parseRoute() {
  const hash = location.hash.slice(1) || "/";
  const m = hash.match(/^\/p\/(.+)$/);
  if (m) return { name: "party", id: decodeURIComponent(m[1]) };
  if (hash === "/clients") return { name: "clients" };
  return { name: (MODE === "local" && LOCAL_ONLY_ROUTES[hash]) || "today" };
}

function navHtml(route) {
  const cur = (n) => (route === n || (n === "clients" && route === "party") ? ' aria-current="page"' : "");
  const link = (href, name, key) => `<a href="${href}"${cur(name)}>${esc(t(key))}</a>`;
  const local = MODE === "local" ? link("#/accounts", "accounts", "nav.accounts") + link("#/cloud", "cloud", "nav.cloud") : "";
  return `<nav class="nav" aria-label="Main">${link("#/", "today", "nav.today")}${link("#/clients", "clients", "nav.clients")}${local}</nav>`;
}

function renderTop() {
  document.title = t("app.title");
  const open = isUnlocked();
  const label = esc(t(open ? "vault.unlocked" : "vault.locked"));
  const signOut = MODE === "cloud" ? `<button type="button" class="ui-btn" data-size="sm" data-tone="ghost" id="signout">${esc(t("auth.signOut"))}</button>` : "";
  top.innerHTML = `<a class="brand" href="#/">🗂️ <span class="brand-name">${esc(t("app.title"))}</span></a>${navHtml(parseRoute().name)}
    <div class="top-tools"><select id="lang" aria-label="Language"><option value="en"${getLang() === "en" ? " selected" : ""}>EN</option><option value="zh"${getLang() === "zh" ? " selected" : ""}>中文</option></select>
    ${signOut}<button type="button" class="ui-btn" id="lock" ${open ? "" : "disabled"} aria-label="${label}" title="${label}">${open ? "🔓" : "🔒"}</button></div>`;
}

/** `navigated` is true only when the user moved to a page (not on re-renders after saving). */
function render(navigated = false) {
  const r = parseRoute();
  if (r.name === "party") { renderDetail(main, r.id); if (navigated) track("party", r.id); }
  else if (r.name === "clients") renderList(main);
  else if (r.name === "accounts") renderItems(main);
  else if (r.name === "cloud") renderCloudPage(main);
  else renderToday(main);
}

top.addEventListener("change", (e) => { if (e.target.id === "lang") { setLang(e.target.value); renderTop(); render(); } });
top.addEventListener("click", async (e) => {
  if (e.target.closest("#lock")) lock();
  if (e.target.closest("#signout")) { await (await import("./cloud/client.js")).getCloud().then((c) => c.signOut()); location.reload(); }
});
window.addEventListener("hashchange", () => { window.scrollTo(0, 0); renderTop(); render(true); });
window.addEventListener("data-changed", () => render());
onLockChange(renderTop);

initI18n();
watchFormMenus();
renderTop();
try {
  // On the web the data is behind login + MFA: nothing is requested until the session has passed both.
  if (MODE === "cloud") await new Promise((ready) => renderAuthPanel(main, { onReady: ready }));
  await refresh();
  render(true);
} catch {
  main.innerHTML = `<div class="empty"><strong>${esc(t("err.load"))}</strong></div>`;
}
