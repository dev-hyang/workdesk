// Detail page section: the party's integrations (its own, tinted when it is a platform, then one per tenant).
import { esc, safeHref } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data } from "../core/state.js";
import { mapsOf } from "../core/tenantView.js";
import { ownIntegration, integrationForMap, integrationsOf, stepsOf } from "../core/lifecycle.js";
import { integrationCardHtml } from "./integrationParts.js";
import { filterLinkItems } from "../core/items.js";
import { btn } from "./detailParts.js";

const tenantName = (m) => m.lessen_name || m.src_name || m.src_id || t("map.src");

function startRow(label, attrs) {
  return `<li class="int-start"><span>${esc(label)}</span>${btn("start-int", t("intg.start"), attrs)}</li>`;
}

export function integrationsHtml(p) {
  const maps = mapsOf(data, p.id), platform = maps.length > 0 || !!p.platform_type;
  const own = ownIntegration(data, p.id);
  const rows = [own ? integrationCardHtml(own, stepsOf(data, own.id), { own: platform }) : startRow(t(platform ? "intg.own" : "intg.plain"), 'data-map=""')];
  for (const m of maps) {
    const it = integrationForMap(data, m.id);
    rows.push(it ? integrationCardHtml(it, stepsOf(data, it.id), { tenant: `${t("intg.tenant")}: ${tenantName(m)}` }) : startRow(`${t("intg.tenant")}: ${tenantName(m)}`, `data-map="${esc(m.id)}"`));
  }
  return `<section class="card"><div class="card-head"><div><h3>${esc(t("intg.section"))}</h3><small class="muted">${esc(t("intg.sectionHint"))}</small></div></div><ul class="int-list">${rows.join("")}</ul></section>`;
}

const RECENT = 6;

/** "Integration links": the newest docs and links across all of the party's integrations; each links on to that integration's Links tab. */
export function integrationLinksHtml(p) {
  const its = integrationsOf(data, p.id), name = new Map(its.map((i) => [i.id, i.name]));
  const all = filterLinkItems(data.integration_item.filter((x) => name.has(x.integration_id)), { sort: "new" });
  if (!all.length) return "";
  const row = (l) => { const h = safeHref(l.url); return `<li class="sitem"><span class="sitem-main"><strong>${h ? `<a href="${esc(h)}" target="_blank" rel="noopener noreferrer">${esc(l.title)}</a>` : esc(l.title)}</strong>
      <small>${[name.get(l.integration_id), l.step && t(`step.${l.step}`), l.link_type && t(`ltype.${l.link_type}`)].filter(Boolean).map(esc).join(" · ")}</small></span></li>`; };
  const more = its.length ? its.map((i) => `<a class="ui-btn" data-size="sm" data-tone="ghost" href="#/i/${encodeURIComponent(i.id)}/links">${esc(its.length > 1 ? i.name : t("intg.allLinks"))}</a>`).join("") : "";
  return `<section class="card"><div class="card-head"><h3>${esc(t("intg.links"))}</h3><span class="acts">${more}</span></div><ul class="sitems">${all.slice(0, RECENT).map(row).join("")}</ul></section>`;
}