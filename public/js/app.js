import { initI18n, t } from "./core/i18n.js";
import { MODE } from "./core/mode.js";
import { refresh, partyById } from "./core/state.js";
import { onLockChange } from "./core/vault.js";
import { track } from "./core/track.js";
import { esc } from "./core/util.js";
import { parseRoute } from "./core/route.js";
import { watchFormMenus } from "../shared/ui-form.js";
import { renderChrome, initShell } from "./ui/shell.js";
import { renderToday } from "./ui/today.js";
import { renderPartyList } from "./ui/partyList.js";
import { renderLinksPage } from "./ui/linksPage.js";
import { renderVaults } from "./ui/vaultsPage.js";
import { renderSettings } from "./ui/settingsPage.js";
import { renderItems } from "./ui/items.js";
import { renderDetail } from "./ui/detail.js";
import { renderReleases } from "./ui/releasesPage.js";
import { renderProfile, renderMeSettings } from "./ui/mePages.js";
import { renderCloudPage } from "./ui/cloudPage.js";
import { renderAuthPanel } from "./ui/authPanel.js";

const main = document.getElementById("main");
const route = () => parseRoute(location.hash, MODE);

const PAGES = {
  today: () => renderToday(main),
  links: () => renderLinksPage(main),
  list: (r) => renderPartyList(main, r.kind),
  vaults: (r) => renderVaults(main, r.partyId),
  settings: () => renderSettings(main),
  accounts: () => renderItems(main),
  cloud: () => renderCloudPage(main),
  "me-profile": () => renderProfile(main),
  "me-settings": () => renderMeSettings(main),
  "me-releases": () => renderReleases(main),
  party: (r, navigated) => { renderDetail(main, r.id); if (navigated) track("party", r.id); },
};

const chrome = () => { const r = route(); renderChrome(r, r.name === "party" ? partyById(r.id) : null); };

/** `navigated` is true only when the user moved to a page (not on re-renders after saving). */
function render(navigated = false) {
  const r = route();
  chrome();
  PAGES[r.name](r, navigated);
}

window.addEventListener("hashchange", () => { window.scrollTo(0, 0); render(true); });
window.addEventListener("data-changed", () => render());
onLockChange(chrome);

initI18n();
watchFormMenus();
initShell({ onLang: () => render() });
chrome();
try {
  // On the web the data is behind login + MFA: nothing is requested until the session has passed both.
  if (MODE === "cloud") await new Promise((ready) => renderAuthPanel(main, { onReady: ready }));
  await refresh();
  render(true);
} catch {
  main.innerHTML = `<div class="empty"><strong>${esc(t("err.load"))}</strong></div>`;
}
