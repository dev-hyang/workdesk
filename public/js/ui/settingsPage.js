// Integrations › Settings: helpers for integration work. Local-only pages are reachable from here (not in the main menu).
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data } from "../core/state.js";
import { MODE } from "../core/mode.js";
import { jiraBaseForm } from "./traceForms.js";

const entry = (href, title, hint) => `<li class="ui-row"><a class="party-link" href="${href}"><span class="pr-main"><strong>${esc(title)}</strong><small>${esc(hint)}</small></span><span class="ui-chev" aria-hidden="true">›</span></a></li>`;

export function renderSettings(root) {
  const local = entry("#/accounts", t("items.title"), t("set.accountsHint")) + (MODE === "local" ? entry("#/cloud", t("cloud.title"), t("set.cloudHint")) : "");
  root.innerHTML = `<div class="page-head"><h1>${esc(t("int.settings"))}</h1></div>
    <p class="muted">${esc(t("set.intro"))}</p>
    <ul class="list">${entry("#/int/settings/names", t("enum.title"), t("enum.hint"))}${local}
      <li class="ui-row"><button type="button" class="party-link set-btn" data-act="jira"><span class="pr-main"><strong>${esc(t("trace.jiraBase"))}</strong><small>${esc(data.meta?.jira_base || t("trace.jiraBaseHint"))}</small></span><span class="ui-chev" aria-hidden="true">›</span></button></li></ul>`;
  root.onclick = (e) => { if (e.target.closest("[data-act=jira]")) jiraBaseForm(); };
}
