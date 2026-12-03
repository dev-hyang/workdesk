// Detail page section: the party's integrations (its own, tinted when it is a platform, then one per tenant).
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data } from "../core/state.js";
import { mapsOf } from "../core/tenantView.js";
import { ownIntegration, integrationForMap, stepsOf } from "../core/lifecycle.js";
import { integrationCardHtml } from "./integrationParts.js";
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
