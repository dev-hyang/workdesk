// One row card on the Clients / Vendors lists: profile summary, click = open details, ⋯ = actions.
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { childrenOf, data } from "../core/state.js";
import { mapsOf } from "../core/tenantView.js";
import { nestedTenantHtml } from "./tenantCard.js";
import { formMenu } from "../../shared/ui-form.js";
import { stageLabel } from "../core/enumLabels.js";
import { badge } from "./detailParts.js";
import { ENVS, STATUS_TONE, ENV_TONE, STAGE_TONE } from "./enums.js";

const menuFor = (p) => formMenu([
  { label: t("party.details"), attrs: `data-act="open" data-id="${p.id}"` },
  { label: t("common.edit"), attrs: `data-act="edit" data-id="${p.id}"` },
  { label: t("party.vaults"), attrs: `data-act="vaults" data-id="${p.id}"` },
  { label: t(p.status === "activated" ? "party.deactivate" : "party.reactivate"), attrs: `data-act="toggle" data-id="${p.id}"`, tone: p.status === "activated" ? "danger" : "" },
], { label: t("common.more") });

function metaLine(p) {
  const creds = childrenOf("credential", p.id).length;
  const bits = [p.onboarding_date && `${t("f.onboarding_date")} ${p.onboarding_date}`, p.live_date && `${t("f.live_date")} ${p.live_date}`, creds && t("party.credCount", { n: creds })];
  return bits.filter(Boolean).map(esc).join(" · ");
}

/** nested = list the platform's tenants inside the card (Platform view). */
const tenantsHtml = (p, nested) => {
  const maps = nested ? mapsOf(data, p.id) : [];
  return maps.length ? `<ul class="tenants" aria-label="${esc(t("view.tenants", { n: maps.length }))}">${maps.map((m) => nestedTenantHtml(m, p)).join("")}</ul>` : "";
};

export function cardHtml(p, nested = false) {
  const sub = [p.short_name, p.code, p.external_id].filter(Boolean).map(esc).join(" · ");
  const envs = ENVS.filter((k) => childrenOf("environment", p.id).some((e) => e.env === k)).map((k) => badge(ENV_TONE[k], t(`env.${k}`), 'data-size="sm" data-outline'));
  const platform = p.platform_type ? badge("neutral", t(`platform.${p.platform_type}`), 'data-size="sm" data-outline') : "";
  const active = p.status === "activated";
  const status = active ? "" : badge(STATUS_TONE[p.status] || "neutral", t(`status.${p.status}`), 'data-size="sm" data-icon="dot"');
  const stage = badge(STAGE_TONE[p.stage] || "neutral", stageLabel(p.stage), 'data-size="sm" data-icon="dot"');
  return `<li class="ui-row pcard" data-variant="card"${active ? "" : " data-off"}>
    <a class="pcard-link" href="#/p/${encodeURIComponent(p.id)}"><span class="pr-main"><strong>${esc(p.name)}</strong><small>${sub || "&nbsp;"}</small></span>
    <span class="pr-badges">${stage}${platform}${status}${envs.join("")}</span>
    <small class="pcard-meta">${metaLine(p)}</small></a>${menuFor(p)}${tenantsHtml(p, nested)}</li>`;
}
