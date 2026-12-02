// "Development trace" section of the client/vendor page: Jira ticket, service, repo, owner, developer, document links.
import { esc, safeHref } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data, childrenOf } from "../core/state.js";
import { jiraHref } from "../core/jira.js";
import { badge, btn } from "./detailParts.js";
import { TRACE_TONE } from "./enums.js";

const out = (href, label) => (safeHref(href) ? `<a href="${esc(safeHref(href))}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>` : "");

function jiraHtml(key) {
  if (!key) return "";
  const href = jiraHref(key, data.meta.jira_base);
  return href ? out(href, key) : esc(key);
}

function rowHtml(x) {
  const jira = jiraHtml(x.jira_key);
  const people = [x.service && `${t("f.service")}: ${esc(x.service)}`, x.owner && `${t("f.owner")}: ${esc(x.owner)}`, x.developer && `${t("f.developer")}: ${esc(x.developer)}`].filter(Boolean).join(" · ");
  const links = [out(x.repo_url, t("f.repo_url")), out(x.doc_url, t("f.doc_url"))].filter(Boolean).join(" · ");
  const small = [people, links, x.notes ? esc(x.notes) : ""].filter(Boolean).map((s) => `<small>${s}</small>`).join("");
  return `<li class="person"><span class="who"><strong>${jira ? `${jira} · ` : ""}${esc(x.title)}</strong>${small}</span>
    <span class="acts">${badge(TRACE_TONE[x.status] || "neutral", t(`tstatus.${x.status}`), 'data-size="sm"')}${btn("edit-trace", t("common.edit"), `data-id="${x.id}"`, "ghost")}</span></li>`;
}

export function traceHtml(p) {
  const rows = childrenOf("trace", p.id);
  return `<section class="card"><div class="card-head"><h3>${esc(t("sec.trace"))}</h3><span class="acts">${btn("add-trace", t("add.trace"))}${btn("jira-base", t("trace.jiraBase"), data.meta.jira_base ? "ghost" : "soft")}</span></div>
    ${rows.length ? `<ul class="people">${rows.map(rowHtml).join("")}</ul>` : `<small>${esc(t("trace.empty"))}</small>`}</section>`;
}
