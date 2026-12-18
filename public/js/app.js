import { initI18n, t } from "./core/i18n.js";
import { MODE } from "./core/mode.js";
import { ensure, partyById, data } from "./core/state.js";
import { tablesFor } from "./core/pageTables.js";
import { onLockChange } from "./core/vault.js";
import { track } from "./core/track.js";
import { esc } from "./core/util.js";
import { parseRoute } from "./core/route.js";
import { featuresOf } from "./core/features.js";
import { watchFormMenus } from "../shared/ui-form.js";
import { setSelectT, initSelectSearch } from "../shared/ui-select.js";
import { renderChrome, initShell } from "./ui/shell.js";
import { initSide } from "./ui/sideNav.js";
import { initTopSearch } from "./ui/topSearch.js";
import { renderToday } from "./ui/today.js";
import { renderPartyList } from "./ui/partyList.js";
import { renderLinksPage } from "./ui/linksPage.js";
import { renderLinkPage } from "./ui/linkPage.js";
import { initListNav, restoreRow } from "./ui/listNav.js";
import { renderGroupsPage } from "./ui/groupsPage.js";
import { renderVaults } from "./ui/vaultsPage.js";
import { renderSettings } from "./ui/settingsPage.js";
import { renderEnumsPage } from "./ui/enumsPage.js";
import { renderItems } from "./ui/items.js";
import { renderDetail } from "./ui/detail.js";
import { renderReleases } from "./ui/releasesPage.js";
import { renderSites } from "./ui/sitesPage.js";
import { renderProfile, renderMeSettings } from "./ui/mePages.js";
import { renderCloudPage } from "./ui/cloudPage.js";
import { renderEmployers } from "./ui/employersPage.js";
import { renderMergePage } from "./ui/mergePage.js";
import { initWorkspaceMenu } from "./ui/workspaceMenu.js";
import { renderAuthPanel } from "./ui/authPanel.js";
import { renderIntegration } from "./ui/integrationPage.js";
import { renderFormPage, rerenderForm, dropForm } from "./ui/formPage.js";
import { getForm } from "./core/formState.js";
import { startNotifier } from "./ui/notifier.js";

const main = document.getElementById("main");
const showLoadError = () => { main.innerHTML = `<div class="empty"><strong>${esc(t("err.load"))}</strong></div>`; };
const route = () => parseRoute(location.hash, MODE, featuresOf(data));

const PAGES = {
  today: () => renderToday(main),
  links: () => renderLinksPage(main),
  link: (r) => renderLinkPage(main, r.id),
  "link-groups": () => renderGroupsPage(main),
  "links-merge": () => renderMergePage(main),
  list: (r) => renderPartyList(main, r.kind),
  vaults: (r) => renderVaults(main, r.partyId),
  settings: () => renderSettings(main),
  "enum-names": () => renderEnumsPage(main),
  accounts: () => renderItems(main, "db"),
  hosts: () => renderItems(main, "host"),
  cloud: () => renderCloudPage(main),
  "me-profile": () => renderProfile(main),
  "me-settings": () => renderMeSettings(main),
  "me-releases": () => renderReleases(main),
  "me-employers": () => renderEmployers(main),
  "me-sites": () => renderSites(main),
  integration: (r) => renderIntegration(main, r.id, r.tab),
  form: () => renderFormPage(main),
  party: (r, navigated) => { renderDetail(main, r.id, r.sub); if (navigated && !r.sub) track("party", r.id); },
};

// The form page keeps the menu of the page it was opened from.
const chromeRoute = () => { const r = route(); return r.name === "form" && getForm() ? parseRoute(getForm().returnHash, MODE, featuresOf(data)) : r; };
const chrome = () => { const r = chromeRoute(); renderChrome(r, r.name === "party" ? partyById(r.id) : r.name === "integration" ? partyById(data.integration.find((i) => i.id === r.id)?.party_id) : null); };

let renderSeq = 0;

/** `navigated` is true only when the user moved to a page (not on re-renders after saving).
 *  The page's tables are loaded first (web: only the missing ones); a newer navigation cancels an older, slower one. */
async function render(navigated = false) {
  const seq = ++renderSeq;
  if (route().name !== "form") dropForm();
  await ensure(tablesFor(chromeRoute().name));   // a form needs what the page it was opened from needs
  if (seq !== renderSeq) return;
  const r = route();   // after the data: the employer's modules decide whether this page exists
  if (r.name === "today" && location.hash && location.hash !== "#/") history.replaceState(null, "", "#/");
  chrome();
  // Each page sets its own handlers on #main; drop the last page's first. A stale one (the party wizard's onsubmit) used to
  // catch later forms' submits, re-save the old party and step back a second time: out of the app.
  main.onclick = main.onsubmit = main.oninput = main.onchange = null;
  PAGES[r.name](r, navigated);
  if (navigated && ["list", "links", "vaults", "party"].includes(r.name)) restoreRow(main);   // back from a detail page: land on the row that was open
}

initListNav(main);
window.addEventListener("hashchange", () => { window.scrollTo(0, 0); render(true).catch(showLoadError); });
window.addEventListener("data-changed", () => { if (route().name !== "form") render().catch(showLoadError); });   // never redraw (and wipe) a form being edited
onLockChange(chrome);

initI18n();
watchFormMenus();
setSelectT(t); initSelectSearch();   // searchable dropdowns (shared with home-pantry): long lists and any <select data-search>
initSide();
initWorkspaceMenu();
initTopSearch();
initShell({ onLang: () => { if (route().name === "form") { chrome(); rerenderForm(main); } else render().catch(showLoadError); } });   // a form is redrawn in place, keeping what was typed
chrome();
try {
  // On the web the data is behind login + MFA: nothing is requested until the session has passed both.
  if (MODE === "cloud") await new Promise((ready) => renderAuthPanel(main, { onReady: ready }));
  await render(true);
  startNotifier();   // daily expiry notification, only when turned on in 我的 › Settings
} catch {
  showLoadError();
}
