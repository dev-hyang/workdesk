// The two halves of the Vaults area: client / vendor credentials (any mode) and my own accounts + DB connections (this computer only).
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { MODE } from "../core/mode.js";

/** Link tabs shown on top of both pages; nothing on the web, where personal accounts do not exist. */
export function vaultTabsHtml(active) {
  if (MODE !== "local") return "";
  const tab = (k, href, label) => `<a class="ui-btn" href="${href}" data-tone="${active === k ? "primary" : "ghost"}"${active === k ? ' aria-current="page"' : ""}>${esc(label)}</a>`;
  return `<nav class="seg vtabs" aria-label="${esc(t("int.vaults"))}">${tab("creds", "#/int/vaults", t("vtab.creds"))}${tab("mine", "#/accounts", t("vtab.mine"))}</nav>`;
}
