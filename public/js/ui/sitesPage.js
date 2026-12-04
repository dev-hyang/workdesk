// 我的 › Sister sites: links to every homeworks / sideworks site, in two groups (content from shared/sister-sites.js).
import { esc } from "../core/util.js";
import { t, getLang } from "../core/i18n.js";
import { sisterSitesHTML } from "../../shared/sister-sites.js";

export function renderSites(root) {
  root.innerHTML = `<div class="page-head"><h1>${esc(t("me.sites"))}</h1></div>
    <p class="muted">${esc(t("me.sitesHint"))}</p>
    ${sisterSitesHTML({ current: "workdesk", lang: getLang() })}`;
}
