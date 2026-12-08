// The two halves of the Vaults area: client / vendor credentials and my own accounts + DB connections (this computer and the web).
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data } from "../core/state.js";
import { featuresOf } from "../core/features.js";

/** Link tabs on top of both pages. Each exists only when its module does (credentials = integrations, my accounts = vault); with one left there is nothing to switch. */
export function vaultTabsHtml(active) {
  const f = featuresOf(data);
  if (!f.includes("integrations") || !f.includes("vault")) return "";
  const tab = (k, href, label) => `<a class="ui-btn" href="${href}" data-tone="${active === k ? "primary" : "ghost"}"${active === k ? ' aria-current="page"' : ""}>${esc(label)}</a>`;
  return `<nav class="seg vtabs" aria-label="${esc(t("int.vaults"))}">${tab("creds", "#/int/vaults", t("vtab.creds"))}${tab("mine", "#/accounts", t("vtab.mine"))}</nav>`;
}
