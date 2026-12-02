import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data, childrenOf } from "../core/state.js";
import { searchParties } from "../core/search.js";
import { partyForm } from "./forms.js";
import { badge } from "./detailParts.js";
import { KINDS, STATUSES, ENVS, STATUS_TONE, ENV_TONE, opts } from "./enums.js";

// Filters live at module level so they survive re-renders (e.g. after saving).
const filters = { q: "", kind: "", status: "" };

const select = (name, label, values, prefix) =>
  `<select data-f="${name}" aria-label="${esc(label)}"><option value="">${esc(label)}: ${esc(t("common.all"))}</option>${opts(prefix, values).map((o) => `<option value="${o.v}"${filters[name] === o.v ? " selected" : ""}>${esc(o.l)}</option>`).join("")}</select>`;

function rowHtml(p) {
  const sub = [p.short_name, p.code, p.external_id].filter(Boolean).map(esc).join(" · ");
  const envs = ENVS.filter((k) => childrenOf("environment", p.id).some((e) => e.env === k)).map((k) => badge(ENV_TONE[k], t(`env.${k}`), 'data-size="sm"'));
  return `<li class="ui-row"><a class="party-link" href="#/p/${encodeURIComponent(p.id)}"><span class="pr-main"><strong>${esc(p.name)}</strong><small>${sub || "&nbsp;"}</small></span>
    <span class="pr-badges">${badge("neutral", t(`kind.${p.kind}`), 'data-size="sm"')}${badge(STATUS_TONE[p.status] || "neutral", t(`status.${p.status}`), 'data-size="sm" data-icon="dot"')}${envs.join("")}</span><span class="ui-chev" aria-hidden="true">›</span></a></li>`;
}

function paint(root) {
  const found = searchParties(data, filters);
  const none = !data.party.length;
  root.querySelector("#res").innerHTML = found.map(rowHtml).join("")
    || `<li class="empty"><strong>${esc(t(none ? "list.noData" : "list.empty"))}</strong>${esc(t(none ? "list.noDataHint" : "list.emptyHint"))}</li>`;
  root.querySelector("#count").textContent = t("list.count", { n: found.length });
}

export function renderList(root) {
  root.innerHTML = `<div class="page-head"><h1>${esc(t("list.title"))}</h1><button type="button" class="ui-btn" data-tone="primary" data-act="new">+ ${esc(t("common.new"))}</button></div>
    <div class="filters"><input class="q" type="search" data-f="q" value="${esc(filters.q)}" placeholder="${esc(t("list.search"))}" aria-label="${esc(t("list.search"))}" autocomplete="off">
    ${select("kind", t("filter.kind"), KINDS, "kind")}${select("status", t("filter.status"), STATUSES, "status")}</div>
    <small id="count" aria-live="polite"></small><ul class="list" id="res"></ul>`;
  paint(root);
  root.oninput = root.onchange = (e) => {
    const f = e.target.dataset.f;
    if (!f) return;
    filters[f] = e.target.value;
    paint(root);
  };
  root.onclick = (e) => { if (e.target.closest("[data-act=new]")) partyForm(); };
}
