// Client / vendor hub: one clickable info card (name, tags, key facts → full details), then one entry row per section.
import { esc } from "../core/util.js";
import { t } from "../core/i18n.js";
import { data, childrenOf } from "../core/state.js";
import { mapsOf } from "../core/tenantView.js";
import { integrationsOf, ownIntegration, stepsOf, currentStep } from "../core/lifecycle.js";
import { showMapping } from "../core/wizardLogic.js";
import { stageLabel } from "../core/enumLabels.js";
import { badge } from "./detailParts.js";
import { STATUS_TONE, STAGE_TONE } from "./enums.js";

const dot = (...bits) => bits.filter(Boolean).map(esc).join(" · ");

/** Sub-pages in display order: key, icon, title key. */
export const SUBS = [
  ["integrations", "🧩", "intg.section"], ["tenants", "🏢", "map.titleMany"], ["envs", "🔑", "sec.environments"],
  ["trace", "🛠️", "sec.trace"], ["contacts", "👥", "hub.contacts"], ["profile", "📇", "sec.profile"],
];

function summaries(p) {
  const its = integrationsOf(data, p.id), own = ownIntegration(data, p.id) || its[0];
  const now = own && currentStep(stepsOf(data, own.id));
  const links = data.integration_item.filter((x) => its.some((i) => i.id === x.integration_id)).length;
  const creds = childrenOf("credential", p.id).length, contacts = childrenOf("contact", p.id).filter((c) => !c.map_id);
  const lessen = contacts.filter((c) => c.side === "lessen").length, maps = mapsOf(data, p.id).length, envs = childrenOf("environment", p.id).length;
  return {
    integrations: dot(its.length && t("hub.intg", { n: its.length }), now && t("intg.current", { step: t(`step.${now.step}`) }), links && t("hub.links", { n: links })),
    tenants: dot(maps && t("hub.maps", { n: maps })),
    envs: dot(envs && t("hub.envs", { n: envs }), creds && t("hub.creds", { n: creds })),
    trace: dot(childrenOf("trace", p.id).length && t("hub.trace", { n: childrenOf("trace", p.id).length })),
    contacts: dot(contacts.length - lessen && t("hub.people", { n: contacts.length - lessen }), lessen && t("hub.lessenPeople", { n: lessen })),
  };
}

/** Sections that apply to this party (tenants only for platforms). */
export const visibleSubs = (p) => SUBS.filter(([k]) => k !== "tenants" || showMapping(p, childrenOf("tenant_map", p.id)));

export function entriesHtml(p) {
  const sum = summaries(p);
  const row = ([k, icon, title]) => `<li class="ui-row hub-row" data-variant="card"><a class="hub-link" href="#/p/${encodeURIComponent(p.id)}/${k}">
    <span class="hub-icon" aria-hidden="true">${icon}</span><span class="hub-main"><strong>${esc(t(title))}</strong><small>${sum[k] || esc(t("hub.empty"))}</small></span><span class="hub-go" aria-hidden="true">›</span></a></li>`;
  return `<ul class="hub-nav" aria-label="${esc(t("hub.sections"))}">${visibleSubs(p).filter(([k]) => k !== "profile").map(row).join("")}</ul>`;
}

/** Kind, stage, platform, (status when not active), short name. */
export function tagsHtml(p) {
  const on = p.status === "activated";
  return [badge("neutral", t(`kind.${p.kind}`)), badge(STAGE_TONE[p.stage] || "neutral", stageLabel(p.stage), 'data-icon="dot"'),
    p.platform_type ? badge("neutral", t(`platform.${p.platform_type}`), "data-outline") : "", on ? "" : badge(STATUS_TONE[p.status] || "neutral", t(`status.${p.status}`), 'data-icon="dot"'),
    p.short_name ? badge("neutral", p.short_name, "data-outline") : ""].join("");
}

/** The info card: the whole card is one link to the full details page. */
export function summaryHtml(p) {
  const meta = dot(p.code, p.external_id, p.onboarding_date && `${t("f.onboarding_date")} ${p.onboarding_date}`, p.live_date && `${t("f.live_date")} ${p.live_date}`);
  return `<a class="card hub-info" href="#/p/${encodeURIComponent(p.id)}/profile" aria-label="${esc(t("sec.profile"))}: ${esc(p.name)}">
    <span class="hub-info-head"><h3>${esc(t("sec.profile"))}</h3><span class="hub-go" aria-hidden="true">›</span></span>
    <strong class="hub-name">${esc(p.name)}</strong><span class="badges hub-tags">${tagsHtml(p)}</span>
    ${meta ? `<small class="hub-meta">${meta}</small>` : ""}${p.notes ? `<span class="hub-notes">${esc(p.notes)}</span>` : ""}</a>`;
}

/** ⋯ menu entries: Edit first, then the party's own actions and quick adds that open the form straight away. */
export function menuItems(p, on) {
  const maps = showMapping(p, childrenOf("tenant_map", p.id));
  return [
    { label: t("common.edit"), attrs: 'data-act="edit-party"' },
    { label: t("party.vaults"), attrs: 'data-act="vaults"' },
    { label: t("add.contact"), attrs: 'data-act="add-contact" data-side="party"' },
    { label: t("add.env"), attrs: 'data-act="add-env"' },
    { label: t("add.cred"), attrs: 'data-act="add-cred" data-env=""' },
    { label: t("add.trace"), attrs: 'data-act="add-trace"' },
    maps && { label: t("map.add"), attrs: 'data-act="add-map"' },
    { label: t(on ? "party.deactivate" : "party.reactivate"), attrs: 'data-act="toggle"', tone: on ? "danger" : "" },
  ];
}
