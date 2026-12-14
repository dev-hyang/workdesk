// The pages of the Vaults area: client / vendor credentials, my DB connections and my machines & systems (this computer and the web).
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data } from "../core/state.js";
import { featuresOf } from "../core/features.js";

const ALL = [["creds", "#/int/vaults", "vtab.creds", "integrations"], ["mine", "#/accounts", "vtab.mine", "vault"], ["hosts", "#/hosts", "vtab.hosts", "vault"]];

/** [[key, href, i18n key]] of the Vaults pages this employer has (credentials need integrations, the other two the vault module). */
export const vaultPages = (features = featuresOf(data)) => (features.includes("vault") ? ALL.filter((p) => features.includes(p[3])).map((p) => p.slice(0, 3)) : []);

/** Which Vaults page a route is ("" = none). */
export const vaultPageOf = (route) => ({ vaults: "creds", accounts: "mine", hosts: "hosts" })[route.name] || "";

/** Link tabs on top of every Vaults page; with one page left there is nothing to switch. */
export function vaultTabsHtml(active) {
  const pages = vaultPages();
  if (pages.length < 2) return "";
  const tab = ([k, href, key]) => `<a class="ui-btn" href="${href}" data-tone="${active === k ? "primary" : "ghost"}"${active === k ? ' aria-current="page"' : ""}><span class="vt-long">${esc(t(key))}</span><span class="vt-short" aria-hidden="true">${esc(t(`${key}Short`))}</span></a>`;
  return `<nav class="seg vtabs" aria-label="${esc(t("int.vaults"))}">${pages.map(tab).join("")}</nav>`;
}
