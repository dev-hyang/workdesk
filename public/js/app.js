import { initI18n, t, getLang, setLang } from "./core/i18n.js";
import { refresh } from "./core/state.js";
import { isUnlocked, lock, onLockChange } from "./core/vault.js";
import { track } from "./core/track.js";
import { esc } from "./core/util.js";
import { watchFormMenus } from "../shared/ui-form.js";
import { renderToday } from "./ui/today.js";
import { renderList } from "./ui/list.js";
import { renderItems } from "./ui/items.js";
import { renderDetail } from "./ui/detail.js";

const main = document.getElementById("main");
const top = document.getElementById("top");

/** "#/" Today · "#/clients" list · "#/accounts" personal accounts & DBs · "#/p/<id>" client detail */
function parseRoute() {
  const hash = location.hash.slice(1) || "/";
  const m = hash.match(/^\/p\/(.+)$/);
  if (m) return { name: "party", id: decodeURIComponent(m[1]) };
  return { name: { "/clients": "clients", "/accounts": "accounts" }[hash] || "today" };
}

function renderTop() {
  document.title = t("app.title");
  const open = isUnlocked(), route = parseRoute().name;
  const cur = (n) => (route === n || (n === "clients" && route === "party") ? ' aria-current="page"' : "");
  top.innerHTML = `<a class="brand" href="#/">🗂️ <span class="brand-name">${esc(t("app.title"))}</span></a>
    <nav class="nav" aria-label="Main"><a href="#/"${cur("today")}>${esc(t("nav.today"))}</a><a href="#/clients"${cur("clients")}>${esc(t("nav.clients"))}</a><a href="#/accounts"${cur("accounts")}>${esc(t("nav.accounts"))}</a></nav>
    <div class="top-tools"><select id="lang" aria-label="Language"><option value="en"${getLang() === "en" ? " selected" : ""}>EN</option><option value="zh"${getLang() === "zh" ? " selected" : ""}>中文</option></select>
    <button type="button" class="ui-btn" id="lock" ${open ? "" : "disabled"} aria-label="${esc(t(open ? "vault.unlocked" : "vault.locked"))}" title="${esc(t(open ? "vault.unlocked" : "vault.locked"))}">${open ? "🔓" : "🔒"}</button></div>`;
}

/** `navigated` is true only when the user moved to a page (not on re-renders after saving). */
function render(navigated = false) {
  const r = parseRoute();
  if (r.name === "party") { renderDetail(main, r.id); if (navigated) track("party", r.id); }
  else if (r.name === "clients") renderList(main);
  else if (r.name === "accounts") renderItems(main);
  else renderToday(main);
}

top.addEventListener("change", (e) => { if (e.target.id === "lang") { setLang(e.target.value); renderTop(); render(); } });
top.addEventListener("click", (e) => { if (e.target.closest("#lock")) lock(); });
window.addEventListener("hashchange", () => { window.scrollTo(0, 0); renderTop(); render(true); });
window.addEventListener("data-changed", () => render());
onLockChange(renderTop);

initI18n();
watchFormMenus();
renderTop();
try {
  await refresh();
  render(true);
} catch {
  main.innerHTML = `<div class="empty"><strong>${esc(t("err.load"))}</strong></div>`;
}
