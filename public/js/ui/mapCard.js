// One row card per tenant mapping: "Source: <platform> : <tenant>  ⇄ (status) ⇄  Lessen: <client> <code>". Click = open it.
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data } from "../core/state.js";
import { tenantStageLabel } from "../core/enumLabels.js";
import { tenantOption, baseOf } from "../core/enumOptions.js";
import { sourceContactName } from "../core/tenantView.js";
import { badge } from "./detailParts.js";
import { STAGE_TONE } from "./enums.js";

const line = (...bits) => bits.filter(Boolean).map(esc).join(" · ") || "&nbsp;";

function statusBadge(m) {
  const o = tenantOption(data.enum_option, m.stage_id);
  return o ? badge(STAGE_TONE[baseOf(o)] || "neutral", tenantStageLabel(m.stage_id), 'data-size="sm" data-icon="dot"') : badge("neutral", t("map.noStatus"), 'data-size="sm" data-outline');
}

/** platformName = the platform party's name (source side). `open` marks the card whose editor is showing. */
export function mapCardHtml(m, platformName, open = false) {
  const src = `${platformName || "—"}${m.src_name ? ` : ${m.src_name}` : ""}`;
  return `<li class="ui-row map-card" data-variant="card"><button type="button" class="map-open" data-act="open-map" data-id="${esc(m.id)}" aria-expanded="${open}">
    <span class="map-side"><small>${esc(t("map.src"))}</small><strong>${esc(src)}</strong><small>${line(m.src_id && `ID ${m.src_id}`, sourceContactName(data, m.id))}</small></span>
    <span class="map-mid"><span class="xarrow" aria-hidden="true"></span>${statusBadge(m)}</span>
    <span class="map-side"><small>${esc(t("map.lessen"))}</small><strong>${esc(m.lessen_name || "—")}</strong><small>${line(m.lessen_code, m.lessen_id && `ID ${m.lessen_id}`, m.tenant_type && t(`tenantType.${m.tenant_type}`))}</small></span></button></li>`;
}
