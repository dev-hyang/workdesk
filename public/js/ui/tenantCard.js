// Tenant rows for the Clients / Vendors lists: nested under a platform card (Platform view) or as their own card (Client view).
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data } from "../core/state.js";
import { tenantStageLabel } from "../core/enumLabels.js";
import { tenantOption, baseOf } from "../core/enumOptions.js";
import { sourceContactName, tenantOnboarding } from "../core/tenantView.js";
import { badge } from "./detailParts.js";
import { STAGE_TONE } from "./enums.js";

function statusBadge(m) {
  const o = tenantOption(data.enum_option, m.stage_id);
  return o ? badge(STAGE_TONE[baseOf(o)] || "neutral", tenantStageLabel(m.stage_id), 'data-size="sm" data-icon="dot"') : "";
}
/** "Onboarding date 2026-03-01" (+ "via platform" when it is the platform's live date); "" when unknown. */
function onboardingText(m, party) {
  const o = tenantOnboarding(data, m, party);
  return o ? `${t("map.onboarding")} ${o.date}${o.fromPlatform ? ` (${t("map.viaPlatform")})` : ""}` : "";
}
const sub = (...bits) => bits.filter(Boolean).map(esc).join(" · ");

/** Compact row inside a platform card: "source tenant ⇄ Lessen client / vendor" + its status. */
export function nestedTenantHtml(m, party) {
  const when = onboardingText(m, party);
  const src = [m.src_name, m.src_id && `ID ${m.src_id}`].filter(Boolean).join(" · ") || t("map.src");
  return `<li><a class="tenant" href="#/p/${encodeURIComponent(party.id)}"><span class="tenant-src">${esc(src)}</span><span class="tenant-mid"><span class="xarrow" aria-hidden="true"></span>${statusBadge(m)}</span>
    <span class="tenant-lessen"><strong>${esc(m.lessen_name || "—")}</strong>${m.lessen_code ? ` <small>${esc(m.lessen_code)}</small>` : ""}${m.tenant_type ? ` <small>· ${esc(t(`tenantType.${m.tenant_type}`))}</small>` : ""}</span>${when ? `<small class="tenant-date">${esc(when)}</small>` : ""}</a></li>`;
}

/** Client view card: the Lessen tenant first, then where it comes from; the platform is a tag. */
export function tenantCardHtml(m, party) {
  const platform = badge("neutral", party.name, 'data-size="sm" data-outline');
  const type = party.platform_type ? badge("neutral", t(`platform.${party.platform_type}`), 'data-size="sm" data-outline') : "";
  return `<li class="ui-row pcard" data-variant="card"><a class="pcard-link" href="#/p/${encodeURIComponent(party.id)}">
    <span class="pr-main"><strong>${esc(m.lessen_name || m.src_name || "—")}</strong><small>${sub(m.lessen_code, m.lessen_id && `ID ${m.lessen_id}`, m.tenant_type && t(`tenantType.${m.tenant_type}`)) || "&nbsp;"}</small></span>
    <span class="pr-badges">${statusBadge(m)}${platform}${type}</span>
    <small class="pcard-meta">${esc(t("map.src"))}: ${sub(party.name, m.src_name, m.src_id && `ID ${m.src_id}`, sourceContactName(data, m.id))}${onboardingText(m, party) ? `<br>${esc(onboardingText(m, party))}` : ""}</small></a></li>`;
}
